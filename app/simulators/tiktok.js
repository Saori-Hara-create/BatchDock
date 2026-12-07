import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sendWebhook } from './lib/client.js';

export async function runTiktokSimulator() {
  const order1 = {
    event_id: 'tiktok-event-20261122-001',
    event_type: 'ORDER_CREATED',
    timestamp: 1795316400,
    data: {
      order_id: 'TT-577820261122',
      order_status: 'AWAITING_SHIPMENT',
      create_time: 1795316400,
      shipping_provider: 'J&T Express',
      buyer_message: '',
      recipient_address: {
        full_name: 'Lê Văn C',
        phone_number: '0923456789',
        address_detail: '789 Hai Bà Trưng, Q.Bình Thạnh, TP.HCM',
      },
      line_items: [
        {
          seller_sku: 'TT-QJ-002-BLUE-L',
          product_name: 'Quần jean slim Blue L',
          quantity: 1,
          sale_price: 360000,
        },
        {
          seller_sku: 'TT-AT-003-WHITE-S',
          product_name: 'Áo polo trắng S',
          quantity: 2,
          sale_price: 200000,
        },
      ],
      total_amount: 760000,
    },
  };

  const statusUpdate = {
    event_id: 'tiktok-event-20261122-002',
    event_type: 'ORDER_STATUS_CHANGE',
    timestamp: 1795320000,
    data: {
      order_id: 'TT-577820261122',
      order_status: 'IN_TRANSIT',
    },
  };

  await sendWebhook('tiktok', order1, 'ORDER_CREATED_WITH_UNMAPPED_SKU');
  await sendWebhook('tiktok', order1, 'DUPLICATE_EVENT');
  await sendWebhook('tiktok', statusUpdate, 'ORDER_STATUS_CHANGE');
}

const isDirectRun =
  process.argv[1] && path.resolve(fileURLToPath(import.meta.url)) === path.resolve(process.argv[1]);
if (isDirectRun) {
  runTiktokSimulator().catch((err) => {
    console.error('[tiktok] Failed:', err.message);
    process.exit(1);
  });
}
