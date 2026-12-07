import { withTransaction } from '../config/db.js';
import { AppError } from '../utils/errors.js';
import {
  buildPaginationMeta,
  parseNonNegativeNumber,
  parsePagination,
  parsePositiveIntId,
  requireNonEmptyString,
} from '../utils/validators.js';
import {
  createProduct,
  createVariantWithInventory,
  findProductById,
  findVariantById,
  listProducts,
  listVariantsByProductId,
  softDeleteProduct,
  softDeleteVariant,
  updateProduct,
  updateVariant,
} from '../repositories/productRepository.js';

function sanitizeVariantForRole(variant, role) {
  if (role === 'owner') return variant;
  const { cost_price: _hidden, ...rest } = variant;
  return rest;
}

export async function getProducts(query) {
  const { page, limit, offset } = parsePagination(query);
  const { rows, total } = await listProducts({
    search: query.search?.trim() || '',
    category: query.category?.trim() || '',
    includeInactive: query.include_inactive === 'true',
    limit,
    offset,
  });
  return { rows, pagination: buildPaginationMeta(page, limit, total) };
}

export async function getProductDetail(rawId, role) {
  const id = parsePositiveIntId(rawId, 'id');
  const product = await findProductById(id);
  if (!product) {
    throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy sản phẩm');
  }
  const variants = await listVariantsByProductId(id);
  return {
    ...product,
    variants: variants.map((v) => sanitizeVariantForRole(v, role)),
  };
}

export async function addProduct(body) {
  const name = requireNonEmptyString(body.name, 'name');
  return createProduct({
    name,
    description: body.description ?? null,
    category: body.category ? String(body.category).trim() : null,
    imageUrl: body.image_url ? String(body.image_url).trim() : null,
  });
}

export async function editProduct(rawId, body) {
  const id = parsePositiveIntId(rawId, 'id');
  const existing = await findProductById(id);
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy sản phẩm');
  }
  const fields = {};
  if (body.name !== undefined) fields.name = requireNonEmptyString(body.name, 'name');
  if (body.description !== undefined) fields.description = body.description;
  if (body.category !== undefined) fields.category = body.category ? String(body.category).trim() : null;
  if (body.image_url !== undefined) fields.imageUrl = body.image_url ? String(body.image_url).trim() : null;
  if (body.is_active !== undefined) fields.isActive = body.is_active ? 1 : 0;
  return updateProduct(id, fields);
}

export async function removeProduct(rawId) {
  const id = parsePositiveIntId(rawId, 'id');
  const existing = await findProductById(id);
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy sản phẩm');
  }
  return softDeleteProduct(id);
}

export async function getProductVariants(rawProductId, role) {
  const productId = parsePositiveIntId(rawProductId, 'productId');
  const product = await findProductById(productId);
  if (!product) {
    throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy sản phẩm');
  }
  const variants = await listVariantsByProductId(productId);
  return variants.map((v) => sanitizeVariantForRole(v, role));
}

export async function addProductVariant(rawProductId, body) {
  const productId = parsePositiveIntId(rawProductId, 'productId');
  const product = await findProductById(productId);
  if (!product) {
    throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy sản phẩm');
  }

  const sku = requireNonEmptyString(body.sku, 'sku');
  const variantName = requireNonEmptyString(body.variant_name, 'variant_name');
  const salePrice = Math.round(parseNonNegativeNumber(body.sale_price, 'sale_price'));
  const costPrice = Math.round(parseNonNegativeNumber(body.cost_price, 'cost_price'));

  try {
    return await withTransaction((conn) =>
      createVariantWithInventory(
        {
          productId,
          sku,
          variantName,
          attributesJson: body.attributes_json ?? null,
          salePrice,
          costPrice,
        },
        conn,
      ),
    );
  } catch (err) {
    if (err?.code === 'ER_DUP_ENTRY') {
      throw new AppError(409, 'DUPLICATE_SKU', `Mã SKU nội bộ '${sku}' đã tồn tại`);
    }
    throw err;
  }
}

export async function editVariant(rawId, body) {
  const id = parsePositiveIntId(rawId, 'id');
  const existing = await findVariantById(id);
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy biến thể sản phẩm');
  }

  const fields = {};
  if (body.sku !== undefined) fields.sku = requireNonEmptyString(body.sku, 'sku');
  if (body.variant_name !== undefined) {
    fields.variantName = requireNonEmptyString(body.variant_name, 'variant_name');
  }
  if (body.attributes_json !== undefined) fields.attributesJson = body.attributes_json;
  if (body.sale_price !== undefined) {
    fields.salePrice = Math.round(parseNonNegativeNumber(body.sale_price, 'sale_price'));
  }
  if (body.cost_price !== undefined) {
    fields.costPrice = Math.round(parseNonNegativeNumber(body.cost_price, 'cost_price'));
  }
  if (body.is_active !== undefined) fields.isActive = body.is_active ? 1 : 0;

  try {
    return await updateVariant(id, fields);
  } catch (err) {
    if (err?.code === 'ER_DUP_ENTRY') {
      throw new AppError(409, 'DUPLICATE_SKU', `Mã SKU nội bộ '${fields.sku}' đã tồn tại`);
    }
    throw err;
  }
}

export async function removeVariant(rawId) {
  const id = parsePositiveIntId(rawId, 'id');
  const existing = await findVariantById(id);
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy biến thể sản phẩm');
  }
  return softDeleteVariant(id);
}
