import { withTransaction } from '../config/db.js';
import { normalizeWebhookPayload } from '../adapters/index.js';
import { AppError } from '../utils/errors.js';
import {
  buildPaginationMeta,
  parseDateRangeBound,
  parsePagination,
  parsePositiveIntId,
  toMysqlUtc,
} from '../utils/validators.js';
import { findChannelByCode } from '../repositories/channelRepository.js';
import {
  findMappingByChannelAndCode,
  insertUnmappedSku,
} from '../repositories/skuMappingRepository.js';
import {
  findOrderByChannelAndExternalId,
  insertOrder,
  insertOrderItem,
  insertOrderStatusLog,
  updateOrderChannelStatus,
} from '../repositories/orderRepository.js';
import {
  findWebhookEvent,
  insertWebhookEvent,
  insertWebhookLog,
  listWebhookLogs,
} from '../repositories/webhookRepository.js';

export async function processWebhook(channelCode, rawBody) {
  const channel = await findChannelByCode(channelCode);
  if (!channel) {
    throw new AppError(404, 'NOT_FOUND', `Kênh bán '${channelCode}' chưa được khai báo trong CSDL`);
  }

  const rawPayloadStr = JSON.stringify(rawBody ?? {});
  if (!channel.is_active) {
    const msg = `Kênh bán '${channelCode}' đang tạm tắt (is_active = 0), từ chối tiếp nhận webhook`;
    await insertWebhookLog({
      channelId: channel.id,
      eventId: typeof rawBody?.event_id === 'string' ? rawBody.event_id : null,
      eventType: typeof rawBody?.event_type === 'string' ? rawBody.event_type : null,
      channelOrderId:
        typeof rawBody?.order_sn === 'string'
          ? rawBody.order_sn
          : typeof rawBody?.order_id === 'string'
            ? rawBody.order_id
            : typeof rawBody?.data?.order_id === 'string'
              ? rawBody.data.order_id
              : null,
      requestPayload: rawPayloadStr,
      result: 'error',
      errorMessage: msg,
    });
    throw new AppError(403, 'CHANNEL_INACTIVE', msg);
  }

  let normalized;
  try {
    normalized = normalizeWebhookPayload(channelCode, rawBody);
  } catch (err) {
    await insertWebhookLog({
      channelId: channel.id,
      eventId: typeof rawBody?.event_id === 'string' ? rawBody.event_id : null,
      eventType: typeof rawBody?.event_type === 'string' ? rawBody.event_type : null,
      channelOrderId:
        typeof rawBody?.order_sn === 'string'
          ? rawBody.order_sn
          : typeof rawBody?.order_id === 'string'
            ? rawBody.order_id
            : typeof rawBody?.data?.order_id === 'string'
              ? rawBody.data.order_id
              : null,
      requestPayload: rawPayloadStr,
      result: 'error',
      errorMessage: err.message,
    });
    throw err;
  }

  const occurredAtMysql = toMysqlUtc(normalized.occurred_at);

  return withTransaction(async (conn) => {
    // 1. Event-level deduplication: (channel_id, event_id)
    const existingEvent = await findWebhookEvent(channel.id, normalized.event_id, conn);
    if (existingEvent) {
      await insertWebhookLog(
        {
          channelId: channel.id,
          eventId: normalized.event_id,
          eventType: normalized.event_type,
          channelOrderId: normalized.channel_order_id,
          requestPayload: rawPayloadStr,
          result: 'duplicate_event',
        },
        conn,
      );
      return {
        httpStatus: 200,
        message: 'Event already processed',
        data: {
          event_id: normalized.event_id,
          result: 'duplicate_event',
          channel_order_id: normalized.channel_order_id,
        },
      };
    }

    // 2. Branch: ORDER_STATUS_CHANGE
    if (normalized.event_type === 'ORDER_STATUS_CHANGE') {
      const order = await findOrderByChannelAndExternalId(
        channel.id,
        normalized.channel_order_id,
        conn,
        true,
      );

      if (!order) {
        // Log order_not_found WITHOUT inserting webhook_events so simulator can retry later
        await insertWebhookLog(
          {
            channelId: channel.id,
            eventId: normalized.event_id,
            eventType: normalized.event_type,
            channelOrderId: normalized.channel_order_id,
            requestPayload: rawPayloadStr,
            result: 'order_not_found',
            errorMessage: 'Order not found for status update; retry after ORDER_CREATED',
          },
          conn,
        );
        return {
          httpStatus: 409,
          errorCode: 'ORDER_NOT_FOUND',
          message: 'Order not found for status update; retry after ORDER_CREATED',
        };
      }

      const existingTime = new Date(order.channel_status_at).getTime();
      const incomingTime = normalized.occurred_at.getTime();

      if (incomingTime <= existingTime) {
        await insertWebhookEvent(
          {
            channelId: channel.id,
            eventId: normalized.event_id,
            eventType: normalized.event_type,
            channelOrderId: normalized.channel_order_id,
            occurredAt: occurredAtMysql,
          },
          conn,
        );
        await insertWebhookLog(
          {
            channelId: channel.id,
            eventId: normalized.event_id,
            eventType: normalized.event_type,
            channelOrderId: normalized.channel_order_id,
            requestPayload: rawPayloadStr,
            result: 'ignored_stale',
          },
          conn,
        );
        return {
          httpStatus: 200,
          message: 'Stale status event ignored',
          data: {
            event_id: normalized.event_id,
            result: 'ignored_stale',
            order_id: order.id,
            channel_order_id: order.channel_order_id,
          },
        };
      }

      // Newer channel status: update ONLY channel_status & channel_status_at, never touch internal status/stock
      await updateOrderChannelStatus(
        {
          orderId: order.id,
          channelStatus: normalized.channel_status,
          channelStatusAt: occurredAtMysql,
        },
        conn,
      );
      await insertWebhookEvent(
        {
          channelId: channel.id,
          eventId: normalized.event_id,
          eventType: normalized.event_type,
          channelOrderId: normalized.channel_order_id,
          occurredAt: occurredAtMysql,
        },
        conn,
      );
      await insertWebhookLog(
        {
          channelId: channel.id,
          eventId: normalized.event_id,
          eventType: normalized.event_type,
          channelOrderId: normalized.channel_order_id,
          requestPayload: rawPayloadStr,
          result: 'updated',
        },
        conn,
      );
      return {
        httpStatus: 200,
        message: 'Channel status updated',
        data: {
          event_id: normalized.event_id,
          result: 'updated',
          order_id: order.id,
          channel_order_id: order.channel_order_id,
          status: order.status,
          channel_status: normalized.channel_status,
        },
      };
    }

    // 3. Branch: ORDER_CREATED — check order-level uniqueness (channel_id, channel_order_id)
    const existingOrder = await findOrderByChannelAndExternalId(
      channel.id,
      normalized.channel_order_id,
      conn,
      true,
    );
    if (existingOrder) {
      // Record webhook_events so re-sending THIS exact event_id later yields duplicate_event
      await insertWebhookEvent(
        {
          channelId: channel.id,
          eventId: normalized.event_id,
          eventType: normalized.event_type,
          channelOrderId: normalized.channel_order_id,
          occurredAt: occurredAtMysql,
        },
        conn,
      );
      await insertWebhookLog(
        {
          channelId: channel.id,
          eventId: normalized.event_id,
          eventType: normalized.event_type,
          channelOrderId: normalized.channel_order_id,
          requestPayload: rawPayloadStr,
          result: 'duplicate_order',
        },
        conn,
      );
      return {
        httpStatus: 200,
        message: 'Order already exists for channel',
        data: {
          event_id: normalized.event_id,
          result: 'duplicate_order',
          order_id: existingOrder.id,
          channel_order_id: existingOrder.channel_order_id,
        },
      };
    }

    // Resolve SKU mappings for every line item
    const resolvedItems = [];
    const unmappedCodes = [];
    for (const item of normalized.items) {
      const mapping = await findMappingByChannelAndCode(channel.id, item.channel_sku_code, conn);
      if (mapping && mapping.is_active) {
        resolvedItems.push({
          ...item,
          variantId: mapping.variant_id,
          costPrice: mapping.cost_price,
        });
      } else {
        resolvedItems.push({
          ...item,
          variantId: null,
          costPrice: null,
        });
        unmappedCodes.push(item.channel_sku_code);
      }
    }

    // Per Week 7 plan: unmapped -> on_hold (unmapped_sku); fully mapped -> pending (stock reservation wired in Week 8)
    const hasUnmapped = unmappedCodes.length > 0;
    const orderStatus = hasUnmapped ? 'on_hold' : 'pending';
    const holdReason = hasUnmapped ? 'unmapped_sku' : null;

    const orderId = await insertOrder(
      {
        channelOrderId: normalized.channel_order_id,
        channelId: channel.id,
        status: orderStatus,
        channelStatus: normalized.channel_status,
        channelStatusAt: occurredAtMysql,
        holdReason,
        shippingCarrier: normalized.shipping_carrier,
        buyerName: normalized.buyer_name,
        buyerPhone: normalized.buyer_phone,
        buyerAddress: normalized.buyer_address,
        totalAmount: normalized.total_amount,
        rawPayload: rawPayloadStr,
        channelCreatedAt: toMysqlUtc(normalized.channel_created_at),
      },
      conn,
    );

    for (const item of resolvedItems) {
      await insertOrderItem(
        {
          orderId,
          variantId: item.variantId,
          channelSkuCode: item.channel_sku_code,
          itemName: item.item_name,
          quantity: item.quantity,
          unitPrice: item.unit_price,
          costPrice: item.costPrice,
        },
        conn,
      );
      if (item.variantId === null) {
        await insertUnmappedSku(
          {
            channelId: channel.id,
            channelSkuCode: item.channel_sku_code,
            orderId,
          },
          conn,
        );
      }
    }

    await insertOrderStatusLog(
      {
        orderId,
        fromStatus: null,
        toStatus: 'pending',
        changedBy: null,
        note: `Tiếp nhận đơn mới từ kênh ${channel.name}`,
      },
      conn,
    );
    if (hasUnmapped) {
      await insertOrderStatusLog(
        {
          orderId,
          fromStatus: 'pending',
          toStatus: 'on_hold',
          changedBy: null,
          note: `Thiếu ánh xạ SKU: ${[...new Set(unmappedCodes)].join(', ')}`,
        },
        conn,
      );
    }

    await insertWebhookEvent(
      {
        channelId: channel.id,
        eventId: normalized.event_id,
        eventType: normalized.event_type,
        channelOrderId: normalized.channel_order_id,
        occurredAt: occurredAtMysql,
      },
      conn,
    );
    await insertWebhookLog(
      {
        channelId: channel.id,
        eventId: normalized.event_id,
        eventType: normalized.event_type,
        channelOrderId: normalized.channel_order_id,
        requestPayload: rawPayloadStr,
        result: 'created',
      },
      conn,
    );

    return {
      httpStatus: 201,
      message: 'Order created',
      data: {
        event_id: normalized.event_id,
        result: 'created',
        order_id: orderId,
        channel_order_id: normalized.channel_order_id,
        status: orderStatus,
        hold_reason: holdReason,
        channel_status: normalized.channel_status,
      },
    };
  });
}

export async function getWebhookLogs(query) {
  const { page, limit, offset } = parsePagination(query);
  const channelId = query.channel_id ? parsePositiveIntId(query.channel_id, 'channel_id') : null;
  const result = query.result ? String(query.result).trim() : '';
  const validResults = [
    'created',
    'updated',
    'duplicate_event',
    'duplicate_order',
    'ignored_stale',
    'order_not_found',
    'error',
  ];
  if (result && !validResults.includes(result)) {
    throw new AppError(400, 'VALIDATION_ERROR', `Giá trị result '${result}' không hợp lệ`);
  }
  const fromUtc = parseDateRangeBound(query.from, false);
  const toUtc = parseDateRangeBound(query.to, true);
  if (fromUtc && toUtc && fromUtc > toUtc) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Ngày bắt đầu không được lớn hơn ngày kết thúc');
  }

  const { rows, total } = await listWebhookLogs({
    channelId,
    result,
    fromUtc,
    toUtc,
    limit,
    offset,
  });
  return { rows, pagination: buildPaginationMeta(page, limit, total) };
}
