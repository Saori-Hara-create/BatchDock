import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sendWebhook } from './lib/client.js';

export async function runShopeeSimulator() {
  const order1 = {
    event_id: 'shopee-event-20261122-001',
    event_type: 'ORDER_CREATED',
    order_sn: 'SH20261122001',
    order_status: 'READY_TO_SHIP',
    create_time: 1795316400,
    update_time: 1795316400,
    shipping_carrier: 'GHN',
    buyer_username: 'buyer_shopee_01',
    recipient_address: {
      name: 'Nguyễn Văn A',
      phone: '0901234567',
      full_address: '123 Lê Lợi, Q.1, TP.HCM',
    },
    item_list: [
      {
        item_id: 100001,
        item_name: 'Áo thun basic',
        item_sku: 'SP-AT-001-RED-M',
        model_sku: 'SP-AT-001-RED-M',
        model_quantity_purchased: 2,
        model_discounted_price: 150000,
      },
      {
        item_id: 100002,
        item_name: 'Quần jean slim',
        item_sku: 'SP-QJ-002-BLUE-L',
        model_sku: 'SP-QJ-002-BLUE-L',
        model_quantity_purchased: 1,
        model_discounted_price: 350000,
      },
    ],
    total_amount: 650000,
  };

  // Second GHN order for batch-picking demo (KS-S01)
  const order2 = {
    event_id: 'shopee-event-20261122-ks-s01',
    event_type: 'ORDER_CREATED',
    order_sn: 'KS-S01',
    order_status: 'READY_TO_SHIP',
    create_time: 1795316500,
    update_time: 1795316500,
    shipping_carrier: 'GHN',
    buyer_username: 'buyer_shopee_02',
    recipient_address: {
      name: 'Hoàng Minh K',
      phone: '0909888777',
      full_address: '45 Hai Bà Trưng, Q.1, TP.HCM',
    },
    item_list: [
      {
        item_id: 100001,
        item_name: 'Áo thun basic Đỏ M',
        item_sku: 'SP-AT-001-RED-M',
        model_sku: 'SP-AT-001-RED-M',
        model_quantity_purchased: 2,
        model_discounted_price: 150000,
      },
    ],
    total_amount: 300000,
  };

  const statusUpdate = {
    event_id: 'shopee-event-20261122-002',
    event_type: 'ORDER_STATUS_CHANGE',
    order_sn: 'SH20261122001',
    order_status: 'SHIPPED',
    update_time: 1795320000,
  };

  await sendWebhook('shopee', order1, 'ORDER_CREATED');
  await sendWebhook('shopee', order1, 'DUPLICATE_EVENT');
  await sendWebhook('shopee', { ...order1, event_id: 'shopee-event-20261122-009' }, 'DUPLICATE_ORDER');
  await sendWebhook('shopee', order2, 'ORDER_CREATED_KS_S01');
  await sendWebhook('shopee', statusUpdate, 'ORDER_STATUS_CHANGE');
}

const isDirectRun =
  process.argv[1] && path.resolve(fileURLToPath(import.meta.url)) === path.resolve(process.argv[1]);
if (isDirectRun) {
  runShopeeSimulator().catch((err) => {
    console.error('[shopee] Failed:', err.message);
    process.exit(1);
  });
}
