import { AppError } from '../utils/errors.js';
import {
  buildPaginationMeta,
  parseDateRangeBound,
  parsePagination,
  parsePositiveIntId,
} from '../utils/validators.js';
import {
  findOrderDetailById,
  listOrderLogsByOrderId,
  listOrders,
} from '../repositories/orderRepository.js';

export async function getOrders(query) {
  const { page, limit, offset } = parsePagination(query);
  const channelId = query.channel_id ? parsePositiveIntId(query.channel_id, 'channel_id') : null;
  const fromUtc = parseDateRangeBound(query.from, false);
  const toUtc = parseDateRangeBound(query.to, true);
  if (fromUtc && toUtc && fromUtc > toUtc) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Ngày bắt đầu không được lớn hơn ngày kết thúc');
  }

  const { rows, total } = await listOrders({
    channelId,
    status: query.status?.trim() || '',
    shippingCarrier: query.shipping_carrier?.trim() || '',
    search: query.search?.trim() || '',
    fromUtc,
    toUtc,
    limit,
    offset,
  });
  return { rows, pagination: buildPaginationMeta(page, limit, total) };
}

export async function getOrderById(rawId, role) {
  const id = parsePositiveIntId(rawId, 'id');
  const detail = await findOrderDetailById(id);
  if (!detail) {
    throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy đơn hàng');
  }
  if (role !== 'owner') {
    return {
      ...detail,
      items: detail.items.map(({ cost_price: _hidden, ...rest }) => rest),
    };
  }
  return detail;
}

export async function getOrderLogs(rawId) {
  const id = parsePositiveIntId(rawId, 'id');
  const detail = await findOrderDetailById(id);
  if (!detail) {
    throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy đơn hàng');
  }
  return listOrderLogsByOrderId(id);
}
