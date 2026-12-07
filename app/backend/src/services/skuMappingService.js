import { withTransaction } from '../config/db.js';
import { AppError } from '../utils/errors.js';
import { parsePositiveIntId, requireNonEmptyString } from '../utils/validators.js';
import { findChannelById } from '../repositories/channelRepository.js';
import { findVariantById } from '../repositories/productRepository.js';
import {
  backfillUnmappedOrderItems,
  findMappingByChannelAndCode,
  findMappingById,
  findUnmappedById,
  ignoreSingleUnmappedSku,
  insertSkuMapping,
  listSkuMappings,
  listUnmappedSkus,
  markPendingUnmappedAsMapped,
  updateSkuMappingRow,
} from '../repositories/skuMappingRepository.js';

async function upsertMappingAndBackfill({ variantId, channelId, channelSkuCode }, conn) {
  const variant = await findVariantById(variantId, conn);
  if (!variant || !variant.is_active) {
    throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy biến thể nội bộ đang hoạt động');
  }
  const channel = await findChannelById(channelId, conn);
  if (!channel) {
    throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy kênh bán');
  }

  const existing = await findMappingByChannelAndCode(channelId, channelSkuCode, conn);
  let mapping;
  if (existing) {
    if (existing.is_active) {
      throw new AppError(
        409,
        'DUPLICATE_SKU_MAPPING',
        `Mã SKU kênh '${channelSkuCode}' trên kênh này đã được ánh xạ và đang hoạt động`,
      );
    }
    // Reactivate soft-deleted mapping with target variant
    mapping = await updateSkuMappingRow(existing.id, { variantId, isActive: true }, conn);
  } else {
    mapping = await insertSkuMapping({ variantId, channelId, channelSkuCode }, conn);
  }

  const backfilledItems = await backfillUnmappedOrderItems(
    { channelId, channelSkuCode, variantId, costPrice: variant.cost_price },
    conn,
  );
  const resolvedUnmapped = await markPendingUnmappedAsMapped(
    { channelId, channelSkuCode, variantId },
    conn,
  );

  return { mapping, backfilled_items: backfilledItems, resolved_unmapped: resolvedUnmapped };
}

export async function getSkuMappings(query) {
  const channelId = query.channel_id ? parsePositiveIntId(query.channel_id, 'channel_id') : null;
  const variantId = query.variant_id ? parsePositiveIntId(query.variant_id, 'variant_id') : null;
  return listSkuMappings({
    channelId,
    variantId,
    search: query.search?.trim() || '',
    includeInactive: query.include_inactive === 'true',
  });
}

export async function addSkuMapping(body) {
  const variantId = parsePositiveIntId(body.variant_id, 'variant_id');
  const channelId = parsePositiveIntId(body.channel_id, 'channel_id');
  const channelSkuCode = requireNonEmptyString(body.channel_sku_code, 'channel_sku_code');

  return withTransaction((conn) =>
    upsertMappingAndBackfill({ variantId, channelId, channelSkuCode }, conn),
  );
}

export async function editSkuMapping(rawId, body) {
  const id = parsePositiveIntId(rawId, 'id');
  const existing = await findMappingById(id);
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy bản ghi ánh xạ SKU');
  }

  const fields = {};
  if (body.variant_id !== undefined) {
    const vId = parsePositiveIntId(body.variant_id, 'variant_id');
    const variant = await findVariantById(vId);
    if (!variant) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy biến thể nội bộ');
    fields.variantId = vId;
  }
  if (body.channel_id !== undefined) {
    const cId = parsePositiveIntId(body.channel_id, 'channel_id');
    const channel = await findChannelById(cId);
    if (!channel) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy kênh bán');
    fields.channelId = cId;
  }
  if (body.channel_sku_code !== undefined) {
    fields.channelSkuCode = requireNonEmptyString(body.channel_sku_code, 'channel_sku_code');
  }
  if (body.is_active !== undefined) {
    fields.isActive = Boolean(body.is_active);
  }

  try {
    return await withTransaction((conn) => updateSkuMappingRow(id, fields, conn));
  } catch (err) {
    if (err?.code === 'ER_DUP_ENTRY') {
      throw new AppError(409, 'DUPLICATE_SKU_MAPPING', 'Cặp (kênh, mã SKU kênh) đã tồn tại');
    }
    throw err;
  }
}

export async function deactivateSkuMapping(rawId) {
  const id = parsePositiveIntId(rawId, 'id');
  const existing = await findMappingById(id);
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy bản ghi ánh xạ SKU');
  }
  return withTransaction((conn) => updateSkuMappingRow(id, { isActive: false }, conn));
}

export async function getUnmappedSkus(query) {
  const channelId = query.channel_id ? parsePositiveIntId(query.channel_id, 'channel_id') : null;
  const status = query.status ? String(query.status).trim() : '';
  if (status && !['pending', 'mapped', 'ignored'].includes(status)) {
    throw new AppError(400, 'VALIDATION_ERROR', "Trạng thái phải là 'pending', 'mapped' hoặc 'ignored'");
  }
  return listUnmappedSkus({ channelId, status });
}

export async function resolveUnmappedSku(rawId, body) {
  const id = parsePositiveIntId(rawId, 'id');
  const action = requireNonEmptyString(body.action, 'action');
  if (!['map', 'ignore'].includes(action)) {
    throw new AppError(400, 'VALIDATION_ERROR', "Thao tác resolve phải là 'map' hoặc 'ignore'");
  }

  return withTransaction(async (conn) => {
    const row = await findUnmappedById(id, conn);
    if (!row) {
      throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy bản ghi SKU chưa ánh xạ');
    }
    if (row.status !== 'pending') {
      throw new AppError(
        409,
        'UNMAPPED_ALREADY_RESOLVED',
        'Bản ghi SKU chưa ánh xạ này đã được xử lý trước đó',
      );
    }

    if (action === 'ignore') {
      const updated = await ignoreSingleUnmappedSku(id, conn);
      return { action: 'ignore', unmapped: updated };
    }

    const variantId = parsePositiveIntId(body.variant_id, 'variant_id');
    const result = await upsertMappingAndBackfill(
      {
        variantId,
        channelId: row.channel_id,
        channelSkuCode: row.channel_sku_code,
      },
      conn,
    );
    return { action: 'map', ...result };
  });
}
