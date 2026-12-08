import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { runMigrations } from '../scripts/migrate.js';
import { runSeed } from '../scripts/seed.js';
import { closePool, getPool } from '../src/config/db.js';
import { createApp } from '../src/app.js';

const SHOPEE_KEY = process.env.WEBHOOK_KEY_SHOPEE || 'shopee-dev-webhook-key-2026';
const LAZADA_KEY = process.env.WEBHOOK_KEY_LAZADA || 'lazada-dev-webhook-key-2026';
const TIKTOK_KEY = process.env.WEBHOOK_KEY_TIKTOK || 'tiktok-dev-webhook-key-2026';

let app;
let ownerToken;
let staffToken;

beforeAll(async () => {
  const testDb = process.env.DB_TEST_NAME || 'batchdock_test';
  await runMigrations({ database: testDb, reset: true });
  await runSeed({ database: testDb });
  app = createApp();

  const ownerRes = await request(app)
    .post('/api/auth/login')
    .send({ username: 'owner1', password: 'owner123' });
  expect(ownerRes.status).toBe(200);
  ownerToken = ownerRes.body.data.token;

  const staffRes = await request(app)
    .post('/api/auth/login')
    .send({ username: 'staff1', password: 'staff123' });
  expect(staffRes.status).toBe(200);
  staffToken = staffRes.body.data.token;
});

afterAll(async () => {
  await closePool();
});

describe('BatchDock Week 7 — Health, Auth & RBAC (UC-01, UC-02)', () => {
  it('GET /api/health returns 200 publicly', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.timestamp).toBeTruthy();
  });

  it('rejects wrong password, SQLi input, and disabled account with proper 401 codes', async () => {
    const badPass = await request(app)
      .post('/api/auth/login')
      .send({ username: 'owner1', password: 'wrong' });
    expect(badPass.status).toBe(401);
    expect(badPass.body.error_code).toBe('AUTH_INVALID_CREDENTIALS');

    const sqli = await request(app)
      .post('/api/auth/login')
      .send({ username: "' OR '1'='1", password: "' OR '1'='1" });
    expect(sqli.status).toBe(401);
    expect(sqli.body.error_code).toBe('AUTH_INVALID_CREDENTIALS');

    const disabled = await request(app)
      .post('/api/auth/login')
      .send({ username: 'staff_cu', password: 'staff123' });
    expect(disabled.status).toBe(401);
    expect(disabled.body.error_code).toBe('AUTH_ACCOUNT_DISABLED');
  });

  it('enforces Bearer token and Owner-only RBAC on /api/users', async () => {
    const noToken = await request(app).get('/api/auth/me');
    expect(noToken.status).toBe(401);
    expect(noToken.body.error_code).toBe('AUTH_TOKEN_REQUIRED');

    const staffMe = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${staffToken}`);
    expect(staffMe.status).toBe(200);
    expect(staffMe.body.data.role).toBe('staff');

    const staffUsers = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${staffToken}`);
    expect(staffUsers.status).toBe(403);
    expect(staffUsers.body.error_code).toBe('FORBIDDEN_ROLE');

    const created = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        username: 'staff_new',
        email: 'staff_new@batchdock.vn',
        password: 'password123',
        role: 'staff',
        full_name: 'Nguyễn Văn Mới',
      });
    expect(created.status).toBe(201);
    const userId = created.body.data.id;

    const dupUser = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        username: 'staff_new',
        email: 'other@batchdock.vn',
        password: 'password123',
        role: 'staff',
        full_name: 'Trùng Username',
      });
    expect(dupUser.status).toBe(409);
    expect(dupUser.body.error_code).toBe('DUPLICATE_USERNAME');

    const locked = await request(app)
      .delete(`/api/users/${userId}`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(locked.status).toBe(200);
    expect(locked.body.data.is_active).toBe(0);

    const loginAfterLock = await request(app)
      .post('/api/auth/login')
      .send({ username: 'staff_new', password: 'password123' });
    expect(loginAfterLock.status).toBe(401);
    expect(loginAfterLock.body.error_code).toBe('AUTH_ACCOUNT_DISABLED');
  });
});

describe('BatchDock Week 7 — Products, Variants (+auto inventory) & Channels (UC-03..UC-05)', () => {
  it('creates product & variant with auto 1:1 inventory (0/0/0) and enforces role visibility', async () => {
    const staffDenied = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ name: 'Không được tạo' });
    expect(staffDenied.status).toBe(403);

    const prodRes = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Áo khoác gió', category: 'Áo', description: 'Chống nước nhẹ' });
    expect(prodRes.status).toBe(201);
    const productId = prodRes.body.data.id;

    const varRes = await request(app)
      .post(`/api/products/${productId}/variants`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        sku: 'AK-004-MINT-M',
        variant_name: 'Xanh Mint - M',
        attributes_json: { color: 'Xanh Mint', size: 'M' },
        sale_price: 420000,
        cost_price: 250000,
      });
    expect(varRes.status).toBe(201);
    expect(varRes.body.data.on_hand).toBe(0);
    expect(varRes.body.data.reserved).toBe(0);
    expect(varRes.body.data.available).toBe(0);

    // Verify row really exists in inventory table
    const [invRows] = await getPool().query(
      'SELECT on_hand, reserved, available FROM inventory WHERE variant_id = ?',
      [varRes.body.data.id],
    );
    expect(invRows).toHaveLength(1);
    expect(invRows[0]).toEqual({ on_hand: 0, reserved: 0, available: 0 });

    // Duplicate SKU -> 409 DUPLICATE_SKU
    const dupSku = await request(app)
      .post(`/api/products/${productId}/variants`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        sku: 'AK-004-MINT-M',
        variant_name: 'Trùng SKU',
        sale_price: 420000,
        cost_price: 250000,
      });
    expect(dupSku.status).toBe(409);
    expect(dupSku.body.error_code).toBe('DUPLICATE_SKU');

    // Staff can read product detail but cost_price is hidden
    const staffDetail = await request(app)
      .get(`/api/products/${productId}`)
      .set('Authorization', `Bearer ${staffToken}`);
    expect(staffDetail.status).toBe(200);
    expect(staffDetail.body.data.variants[0].cost_price).toBeUndefined();

    // Owner sees cost_price
    const ownerDetail = await request(app)
      .get(`/api/products/${productId}`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(ownerDetail.body.data.variants[0].cost_price).toBe(250000);
  });

  it('validates channel fee_rate range [0..100] and Owner-only updates', async () => {
    const listRes = await request(app)
      .get('/api/channels')
      .set('Authorization', `Bearer ${staffToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.length).toBe(3);

    const shopee = listRes.body.data.find((c) => c.code === 'shopee');
    const badFee = await request(app)
      .put(`/api/channels/${shopee.id}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ fee_rate: 120 });
    expect(badFee.status).toBe(400);
    expect(badFee.body.error_code).toBe('VALIDATION_ERROR');

    const okFee = await request(app)
      .put(`/api/channels/${shopee.id}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ fee_rate: 6.5 });
    expect(okFee.status).toBe(200);
    expect(okFee.body.data.fee_rate).toBe(6.5);
  });

  it('supports Owner channel CRUD, integration metadata without leaking secrets, and blocks webhooks when inactive (UC-05)', async () => {
    const listRes = await request(app)
      .get('/api/channels')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(listRes.status).toBe(200);
    const shopee = listRes.body.data.find((c) => c.code === 'shopee');
    expect(shopee.webhook_endpoint).toBe('/api/webhook/shopee');
    expect(shopee.adapter_supported).toBe(true);
    expect(shopee.webhook_key_configured).toBe(true);
    expect(JSON.stringify(shopee)).not.toContain(SHOPEE_KEY);

    // Staff cannot create channels
    const staffCreate = await request(app)
      .post('/api/channels')
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ code: 'tiki', name: 'Tiki', fee_rate: 4.5 });
    expect(staffCreate.status).toBe(403);
    expect(staffCreate.body.error_code).toBe('FORBIDDEN_ROLE');

    // Invalid code format -> 400 VALIDATION_ERROR
    const badCode = await request(app)
      .post('/api/channels')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ code: 'Tiki Shop!', name: 'Tiki', fee_rate: 4.5 });
    expect(badCode.status).toBe(400);
    expect(badCode.body.error_code).toBe('VALIDATION_ERROR');

    // Owner creates new channel (tiki) -> adapter_supported & webhook_key_configured are false
    const created = await request(app)
      .post('/api/channels')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ code: 'TIKI', name: 'Tiki', fee_rate: 4.5 });
    expect(created.status).toBe(201);
    expect(created.body.data.code).toBe('tiki');
    expect(created.body.data.webhook_endpoint).toBe('/api/webhook/tiki');
    expect(created.body.data.adapter_supported).toBe(false);
    expect(created.body.data.webhook_key_configured).toBe(false);
    const tikiId = created.body.data.id;

    // Duplicate channel code -> 409 DUPLICATE_CHANNEL_CODE
    const dupChan = await request(app)
      .post('/api/channels')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ code: 'tiki', name: 'Tiki Duplicate', fee_rate: 4 });
    expect(dupChan.status).toBe(409);
    expect(dupChan.body.error_code).toBe('DUPLICATE_CHANNEL_CODE');

    // Owner updates name, fee_rate, and toggles is_active
    const updated = await request(app)
      .put(`/api/channels/${tikiId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Tiki Trading', fee_rate: 5.25, is_active: false });
    expect(updated.status).toBe(200);
    expect(updated.body.data.name).toBe('Tiki Trading');
    expect(updated.body.data.fee_rate).toBe(5.25);
    expect(updated.body.data.is_active).toBe(0);

    // Disabling an active integrated channel (lazada) blocks its webhook with 403 CHANNEL_INACTIVE
    const lazada = listRes.body.data.find((c) => c.code === 'lazada');
    const disableLazada = await request(app)
      .put(`/api/channels/${lazada.id}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ is_active: false });
    expect(disableLazada.status).toBe(200);
    expect(disableLazada.body.data.is_active).toBe(0);

    const blockedWebhook = await request(app)
      .post('/api/webhook/lazada')
      .set('X-Webhook-Key', LAZADA_KEY)
      .send({
        event_id: 'lazada-inactive-check-001',
        event_type: 'ORDER_CREATED',
        order_id: 'LZ-INACTIVE-001',
        status: 'pending',
        created_at: '2026-11-22T10:00:00+07:00',
        updated_at: '2026-11-22T10:00:00+07:00',
        shipping_provider: 'GHTK',
        customer_name: 'Test Inactive',
        customer_phone: '0912345678',
        shipping_address: 'Test',
        order_items: [{ sku: 'LZ-AT-001-RED-M', name: 'Áo', quantity: 1, paid_price: 145000 }],
        payment_total: 145000,
      });
    expect(blockedWebhook.status).toBe(403);
    expect(blockedWebhook.body.error_code).toBe('CHANNEL_INACTIVE');

    // Re-enable lazada so subsequent tests continue cleanly
    const enableLazada = await request(app)
      .put(`/api/channels/${lazada.id}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ is_active: true });
    expect(enableLazada.status).toBe(200);
    expect(enableLazada.body.data.is_active).toBe(1);
  });
});

describe('BatchDock Week 7 — 3-Channel Webhooks, Dedup & SKU Backfill (UC-07..UC-12)', () => {
  const shopeeOrderPayload = {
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
        model_sku: '', // tests fallback to item_sku when model_sku is empty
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

  it('rejects invalid webhook key (401), unknown channel (404), and bad payload (400 + logged)', async () => {
    const badKey = await request(app)
      .post('/api/webhook/shopee')
      .set('X-Webhook-Key', 'wrong-key')
      .send(shopeeOrderPayload);
    expect(badKey.status).toBe(401);
    expect(badKey.body.error_code).toBe('WEBHOOK_KEY_INVALID');

    const badChannel = await request(app)
      .post('/api/webhook/tiki')
      .set('X-Webhook-Key', SHOPEE_KEY)
      .send(shopeeOrderPayload);
    expect(badChannel.status).toBe(404);

    const badPayload = await request(app)
      .post('/api/webhook/shopee')
      .set('X-Webhook-Key', SHOPEE_KEY)
      .send({ event_id: 'bad-evt-1', event_type: 'ORDER_CREATED', order_sn: 'X' });
    expect(badPayload.status).toBe(400);
    expect(badPayload.body.error_code).toBe('VALIDATION_ERROR');
  });

  it('handles ORDER_STATUS_CHANGE before order exists (409 retryable), 2-key dedup chain, and stale status', async () => {
    const earlyStatus = {
      event_id: 'shopee-event-20261122-002',
      event_type: 'ORDER_STATUS_CHANGE',
      order_sn: 'SH20261122001',
      order_status: 'SHIPPED',
      update_time: 1795320000,
    };

    // 1. Status change arrives BEFORE order -> 409 ORDER_NOT_FOUND (not recorded in webhook_events)
    const earlyRes = await request(app)
      .post('/api/webhook/shopee')
      .set('X-Webhook-Key', SHOPEE_KEY)
      .send(earlyStatus);
    expect(earlyRes.status).toBe(409);
    expect(earlyRes.body.error_code).toBe('ORDER_NOT_FOUND');

    // 2. Create order -> 201 created (fully mapped -> pending in Week 7)
    const createRes = await request(app)
      .post('/api/webhook/shopee')
      .set('X-Webhook-Key', SHOPEE_KEY)
      .send(shopeeOrderPayload);
    expect(createRes.status).toBe(201);
    expect(createRes.body.data.result).toBe('created');
    expect(createRes.body.data.status).toBe('pending');
    const orderId = createRes.body.data.order_id;

    // 3. Re-send same event_id -> 200 duplicate_event
    const dupEvtRes = await request(app)
      .post('/api/webhook/shopee')
      .set('X-Webhook-Key', SHOPEE_KEY)
      .send(shopeeOrderPayload);
    expect(dupEvtRes.status).toBe(200);
    expect(dupEvtRes.body.data.result).toBe('duplicate_event');

    // 4. New event_id B with SAME order_sn -> 200 duplicate_order (records event_id B)
    const dupOrderPayload = { ...shopeeOrderPayload, event_id: 'shopee-event-20261122-009' };
    const dupOrdRes = await request(app)
      .post('/api/webhook/shopee')
      .set('X-Webhook-Key', SHOPEE_KEY)
      .send(dupOrderPayload);
    expect(dupOrdRes.status).toBe(200);
    expect(dupOrdRes.body.data.result).toBe('duplicate_order');

    // 5. Re-send exact event_id B -> 200 duplicate_event!
    const dupOrdRetry = await request(app)
      .post('/api/webhook/shopee')
      .set('X-Webhook-Key', SHOPEE_KEY)
      .send(dupOrderPayload);
    expect(dupOrdRetry.status).toBe(200);
    expect(dupOrdRetry.body.data.result).toBe('duplicate_event');

    // 6. Retry the earlier ORDER_STATUS_CHANGE (same event_id!) -> succeeds 200 updated!
    const retryStatus = await request(app)
      .post('/api/webhook/shopee')
      .set('X-Webhook-Key', SHOPEE_KEY)
      .send(earlyStatus);
    expect(retryStatus.status).toBe(200);
    expect(retryStatus.body.data.result).toBe('updated');
    expect(retryStatus.body.data.channel_status).toBe('SHIPPED');
    expect(retryStatus.body.data.status).toBe('pending'); // internal status isolated

    // 7. Older status update -> 200 ignored_stale
    const staleRes = await request(app)
      .post('/api/webhook/shopee')
      .set('X-Webhook-Key', SHOPEE_KEY)
      .send({
        event_id: 'shopee-event-20261122-003',
        event_type: 'ORDER_STATUS_CHANGE',
        order_sn: 'SH20261122001',
        order_status: 'UNPAID',
        update_time: 1795316500,
      });
    expect(staleRes.status).toBe(200);
    expect(staleRes.body.data.result).toBe('ignored_stale');

    // Verify order detail still has SHIPPED and exactly 1 order in DB
    const detail = await request(app)
      .get(`/api/orders/${orderId}`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(detail.status).toBe(200);
    expect(detail.body.data.channel_status).toBe('SHIPPED');
    expect(detail.body.data.items).toHaveLength(2);
    expect(detail.body.data.items[0].sku).toBe('AT-001-RED-M');
  });

  it('processes Lazada & TikTok orders, creates unmapped_skus, and resolves map/ignore correctly', async () => {
    // Lazada order (fully mapped)
    const lazadaRes = await request(app)
      .post('/api/webhook/lazada')
      .set('X-Webhook-Key', LAZADA_KEY)
      .send({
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
          { sku: 'LZ-AT-001-RED-M', name: 'Áo thun basic Đỏ M', quantity: 3, paid_price: 145000 },
        ],
        payment_total: 435000,
      });
    expect(lazadaRes.status).toBe(201);
    expect(lazadaRes.body.data.status).toBe('pending');

    // TikTok order with 1 mapped SKU + 1 unmapped SKU (TT-AT-003-WHITE-S)
    const tiktokRes = await request(app)
      .post('/api/webhook/tiktok')
      .set('X-Webhook-Key', TIKTOK_KEY)
      .send({
        event_id: 'tiktok-event-20261122-001',
        event_type: 'ORDER_CREATED',
        timestamp: 1795316400,
        data: {
          order_id: 'TT-577820261122',
          order_status: 'AWAITING_SHIPMENT',
          create_time: 1795316400,
          shipping_provider: 'J&T Express',
          recipient_address: {
            full_name: 'Lê Văn C',
            phone_number: '0923456789',
            address_detail: '789 Hai Bà Trưng, Q.Bình Thạnh, TP.HCM',
          },
          line_items: [
            { seller_sku: 'TT-QJ-002-BLUE-L', product_name: 'Quần jean slim', quantity: 1, sale_price: 360000 },
            { seller_sku: 'TT-AT-003-WHITE-S', product_name: 'Áo polo trắng S', quantity: 2, sale_price: 200000 },
          ],
          total_amount: 760000,
        },
      });
    expect(tiktokRes.status).toBe(201);
    expect(tiktokRes.body.data.status).toBe('on_hold');
    expect(tiktokRes.body.data.hold_reason).toBe('unmapped_sku');
    const tiktokOrderId = tiktokRes.body.data.order_id;

    // Another TikTok order with a different unknown SKU to test action=ignore isolation
    const tiktokRes2 = await request(app)
      .post('/api/webhook/tiktok')
      .set('X-Webhook-Key', TIKTOK_KEY)
      .send({
        event_id: 'tiktok-event-20261122-099',
        event_type: 'ORDER_CREATED',
        timestamp: 1795316500,
        data: {
          order_id: 'TT-577820261199',
          order_status: 'AWAITING_SHIPMENT',
          create_time: 1795316500,
          shipping_provider: 'J&T Express',
          recipient_address: {
            full_name: 'Phạm D',
            phone_number: '0933333333',
            address_detail: '12 Quang Trung, Hà Nội',
          },
          line_items: [
            { seller_sku: 'TT-PROMO-UNKNOWN', product_name: 'Quà tặng lạ', quantity: 1, sale_price: 0 },
          ],
          total_amount: 0,
        },
      });
    expect(tiktokRes2.status).toBe(201);
    expect(tiktokRes2.body.data.status).toBe('on_hold');

    // Staff views unmapped_skus & resolves TT-AT-003-WHITE-S via action='map' (per G2)
    const unmappedRes = await request(app)
      .get('/api/unmapped-skus?status=pending')
      .set('Authorization', `Bearer ${staffToken}`);
    expect(unmappedRes.status).toBe(200);
    const poloUnmapped = unmappedRes.body.data.find((u) => u.channel_sku_code === 'TT-AT-003-WHITE-S');
    const promoUnmapped = unmappedRes.body.data.find((u) => u.channel_sku_code === 'TT-PROMO-UNKNOWN');
    expect(poloUnmapped).toBeTruthy();
    expect(promoUnmapped).toBeTruthy();

    // Find AT-003-WHITE-S variant id
    const [[poloVariant]] = await getPool().query(
      "SELECT id, cost_price FROM product_variants WHERE sku = 'AT-003-WHITE-S'",
    );

    const resolveMap = await request(app)
      .post(`/api/unmapped-skus/${poloUnmapped.id}/resolve`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ action: 'map', variant_id: poloVariant.id });
    expect(resolveMap.status).toBe(200);
    expect(resolveMap.body.data.backfilled_items).toBe(1);

    // Check order_items backfilled with variant_id and snapshot cost_price
    const orderDetail = await request(app)
      .get(`/api/orders/${tiktokOrderId}`)
      .set('Authorization', `Bearer ${ownerToken}`);
    const backfilledLine = orderDetail.body.data.items.find(
      (i) => i.channel_sku_code === 'TT-AT-003-WHITE-S',
    );
    expect(backfilledLine.variant_id).toBe(poloVariant.id);
    expect(backfilledLine.cost_price).toBe(poloVariant.cost_price);

    // Re-resolving already mapped row -> 409 UNMAPPED_ALREADY_RESOLVED
    const resolveAgain = await request(app)
      .post(`/api/unmapped-skus/${poloUnmapped.id}/resolve`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ action: 'ignore' });
    expect(resolveAgain.status).toBe(409);
    expect(resolveAgain.body.error_code).toBe('UNMAPPED_ALREADY_RESOLVED');

    // Ignore promoUnmapped -> marks ONLY that row ignored
    const resolveIgnore = await request(app)
      .post(`/api/unmapped-skus/${promoUnmapped.id}/resolve`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ action: 'ignore' });
    expect(resolveIgnore.status).toBe(200);
    expect(resolveIgnore.body.data.unmapped.status).toBe('ignored');

    // Webhook logs: Owner sees logs, Staff gets 403
    const staffLogs = await request(app)
      .get('/api/webhook-logs')
      .set('Authorization', `Bearer ${staffToken}`);
    expect(staffLogs.status).toBe(403);

    const ownerLogs = await request(app)
      .get('/api/webhook-logs?limit=50')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(ownerLogs.status).toBe(200);
    const seenResults = new Set(ownerLogs.body.data.map((l) => l.result));
    expect(seenResults.has('created')).toBe(true);
    expect(seenResults.has('updated')).toBe(true);
    expect(seenResults.has('duplicate_event')).toBe(true);
    expect(seenResults.has('duplicate_order')).toBe(true);
    expect(seenResults.has('ignored_stale')).toBe(true);
    expect(seenResults.has('order_not_found')).toBe(true);
    expect(seenResults.has('error')).toBe(true);
  });

  it('supports PUT/DELETE on products and variants with soft deactivation (UC-03)', async () => {
    const prodRes = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Mũ lưỡi trai', category: 'Phụ kiện' });
    expect(prodRes.status).toBe(201);
    const productId = prodRes.body.data.id;

    const updatedProd = await request(app)
      .put(`/api/products/${productId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Mũ lưỡi trai cotton', description: 'Đã cập nhật' });
    expect(updatedProd.status).toBe(200);
    expect(updatedProd.body.data.name).toBe('Mũ lưỡi trai cotton');

    const varRes = await request(app)
      .post(`/api/products/${productId}/variants`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ sku: 'MLT-01-MINT', variant_name: 'Mint', sale_price: 120000, cost_price: 60000 });
    expect(varRes.status).toBe(201);
    const variantId = varRes.body.data.id;

    const updatedVar = await request(app)
      .put(`/api/variants/${variantId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ sale_price: 135000, cost_price: 65000 });
    expect(updatedVar.status).toBe(200);
    expect(updatedVar.body.data.sale_price).toBe(135000);
    expect(updatedVar.body.data.cost_price).toBe(65000);

    const delVar = await request(app)
      .delete(`/api/variants/${variantId}`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(delVar.status).toBe(200);
    expect(delVar.body.data.is_active).toBe(0);

    const delProd = await request(app)
      .delete(`/api/products/${productId}`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(delProd.status).toBe(200);
    expect(delProd.body.data.is_active).toBe(0);
  });

  it('reactivates deactivated SKU mapping and never overwrites cost_price of already-mapped items', async () => {
    const [[shopeeChannel]] = await getPool().query("SELECT id FROM channels WHERE code = 'shopee'");
    const [[shirtVariant]] = await getPool().query(
      "SELECT id, cost_price FROM product_variants WHERE sku = 'AT-001-RED-M'",
    );

    // Find active mapping for SP-AT-001-RED-M, deactivate it, then reactivate it
    const listMaps = await request(app)
      .get(`/api/sku-mappings?channel_id=${shopeeChannel.id}&search=SP-AT-001-RED-M`)
      .set('Authorization', `Bearer ${staffToken}`);
    expect(listMaps.status).toBe(200);
    const existingMap = listMaps.body.data[0];

    // Record original cost_price on already-mapped Shopee order item
    const [[origItem]] = await getPool().query(
      "SELECT id, cost_price FROM order_items WHERE channel_sku_code = 'SP-AT-001-RED-M' LIMIT 1",
    );
    expect(origItem.cost_price).toBe(shirtVariant.cost_price);

    // Owner changes variant cost_price AFTER earlier order was mapped
    await request(app)
      .put(`/api/variants/${shirtVariant.id}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ cost_price: 95000 });

    // Soft-delete mapping then reactivate via POST /api/sku-mappings
    const offRes = await request(app)
      .delete(`/api/sku-mappings/${existingMap.id}`)
      .set('Authorization', `Bearer ${staffToken}`);
    expect(offRes.status).toBe(200);
    expect(offRes.body.data.is_active).toBe(0);

    const reactivateRes = await request(app)
      .post('/api/sku-mappings')
      .set('Authorization', `Bearer ${staffToken}`)
      .send({
        channel_id: shopeeChannel.id,
        variant_id: shirtVariant.id,
        channel_sku_code: 'SP-AT-001-RED-M',
      });
    expect(reactivateRes.status).toBe(201);
    expect(reactivateRes.body.data.mapping.id).toBe(existingMap.id);
    expect(reactivateRes.body.data.mapping.is_active).toBe(1);

    // Confirm previously mapped order_item kept its historical cost_price (80000, NOT 95000)
    const [[afterItem]] = await getPool().query('SELECT cost_price FROM order_items WHERE id = ?', [
      origItem.id,
    ]);
    expect(afterItem.cost_price).toBe(origItem.cost_price);

    // Restore original cost_price
    await request(app)
      .put(`/api/variants/${shirtVariant.id}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ cost_price: origItem.cost_price });
  });

  it('filters GET /api/orders by channel, status, shipping_carrier, search and returns order logs (UC-12)', async () => {
    const [[tiktokChannel]] = await getPool().query("SELECT id FROM channels WHERE code = 'tiktok'");

    const filtered = await request(app)
      .get(
        `/api/orders?channel_id=${tiktokChannel.id}&status=on_hold&shipping_carrier=${encodeURIComponent('J&T Express')}&search=TT-577820261122`,
      )
      .set('Authorization', `Bearer ${staffToken}`);
    expect(filtered.status).toBe(200);
    expect(filtered.body.data).toHaveLength(1);
    expect(filtered.body.data[0].channel_order_id).toBe('TT-577820261122');
    const orderId = filtered.body.data[0].id;

    const logsRes = await request(app)
      .get(`/api/orders/${orderId}/logs`)
      .set('Authorization', `Bearer ${staffToken}`);
    expect(logsRes.status).toBe(200);
    expect(logsRes.body.data.length).toBeGreaterThanOrEqual(2);
    expect(logsRes.body.data[0].to_status).toBe('pending');
    expect(logsRes.body.data[1].to_status).toBe('on_hold');
  });
});
