import { ok } from '../utils/errors.js';
import { getWebhookLogs, processWebhook } from '../services/webhookService.js';
import { getOrderById, getOrderLogs, getOrders } from '../services/orderService.js';

export async function receiveWebhookController(req, res) {
  const outcome = await processWebhook(req.webhookChannelCode, req.body);
  if (outcome.httpStatus >= 400) {
    return res.status(outcome.httpStatus).json({
      success: false,
      message: outcome.message,
      error_code: outcome.errorCode,
    });
  }
  return ok(res, outcome.data, outcome.message, outcome.httpStatus);
}

export async function listWebhookLogsController(req, res) {
  const { rows, pagination } = await getWebhookLogs(req.query);
  return ok(res, rows, 'Nhật ký webhook', 200, pagination);
}

export async function listOrdersController(req, res) {
  const { rows, pagination } = await getOrders(req.query);
  return ok(res, rows, 'Danh sách đơn hàng đa kênh', 200, pagination);
}

export async function getOrderController(req, res) {
  const data = await getOrderById(req.params.id, req.user.role);
  return ok(res, data, 'Chi tiết đơn hàng');
}

export async function getOrderLogsController(req, res) {
  const data = await getOrderLogs(req.params.id);
  return ok(res, data, 'Lịch sử trạng thái đơn hàng');
}
