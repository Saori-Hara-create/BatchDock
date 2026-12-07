import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sendWebhook } from './lib/client.js';

export async function runLazadaSimulator() {
  const order1 = {
    event_id: 'lazada-event-20261122-001',
    event_type: 'ORDER_CREATED',
    order_id: 'LZ-20261122-0001',
    status: 'pending',
    created_at: '2026-11-22T10:00:00+07:00',
    updated_at: '2026-11-22T10:00:00+07:00',
    shipping_provider: 'GHTK',
    customer_name: 'Trần Thị B',
    customer_phone: '0912345678',
    shipping_address: '456 Nguyễn Huệ, Q.3, TP.HCM',
    order_items: [
      {
        sku: 'LZ-AT-001-RED-M',
        name: 'Áo thun basic Đỏ M',
        quantity: 3,
        paid_price: 145000,
      },
    ],
    payment_total: 435000,
  };

  // Same GHN carrier order for cross-channel batch demo (KS-L01)
  const order2 = {
    event_id: 'lazada-event-20261122-ks-l01',
    event_type: 'ORDER_CREATED',
    order_id: 'KS-L01',
    status: 'pending',
    created_at: '2026-11-22T10:05:00+07:00',
    updated_at: '2026-11-22T10:05:00+07:00',
    shipping_provider: 'GHN',
    customer_name: 'Nguyễn Lan Anh',
    customer_phone: '0918222333',
    shipping_address: '88 Cách Mạng Tháng 8, Q.3, TP.HCM',
    order_items: [
      {
        sku: 'LZ-AT-001-RED-M',
        name: 'Áo thun basic Đỏ M',
        quantity: 3,
        paid_price: 145000,
      },
    ],
    payment_total: 435000,
  };

  const statusUpdate = {
    event_id: 'lazada-event-20261122-002',
    event_type: 'ORDER_STATUS_CHANGE',
    order_id: 'LZ-20261122-0001',
    status: 'ready_to_ship',
    updated_at: '2026-11-22T11:00:00+07:00',
  };

  await sendWebhook('lazada', order1, 'ORDER_CREATED');
  await sendWebhook('lazada', order1, 'DUPLICATE_EVENT');
  await sendWebhook('lazada', order2, 'ORDER_CREATED_KS_L01');
  await sendWebhook('lazada', statusUpdate, 'ORDER_STATUS_CHANGE');
}

const isDirectRun =
  process.argv[1] && path.resolve(fileURLToPath(import.meta.url)) === path.resolve(process.argv[1]);
if (isDirectRun) {
  runLazadaSimulator().catch((err) => {
    console.error('[lazada] Failed:', err.message);
    process.exit(1);
  });
}
