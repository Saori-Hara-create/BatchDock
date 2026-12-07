import { Router } from 'express';
import { asyncHandler, ok } from '../utils/errors.js';
import { requireAuth, requireRole, requireWebhookKey } from '../middlewares/auth.js';
import { loginController, meController } from '../controllers/authController.js';
import {
  createUserController,
  deleteUserController,
  listUsersController,
  updateUserController,
} from '../controllers/userController.js';
import {
  createProductController,
  createVariantController,
  deleteProductController,
  deleteVariantController,
  getProductController,
  listProductsController,
  listVariantsController,
  updateProductController,
  updateVariantController,
} from '../controllers/productController.js';
import {
  createChannelController,
  createSkuMappingController,
  deleteSkuMappingController,
  listChannelsController,
  listSkuMappingsController,
  listUnmappedSkusController,
  resolveUnmappedSkuController,
  updateChannelController,
  updateSkuMappingController,
} from '../controllers/channelSkuController.js';
import {
  getOrderController,
  getOrderLogsController,
  listOrdersController,
  listWebhookLogsController,
  receiveWebhookController,
} from '../controllers/orderWebhookController.js';

export function createApiRouter() {
  const router = Router();

  // 12. Health Check (Public)
  router.get('/health', (_req, res) => {
    ok(res, { timestamp: new Date().toISOString() }, 'OK');
  });

  // 1. Auth
  router.post('/auth/login', asyncHandler(loginController));
  router.get('/auth/me', requireAuth, asyncHandler(meController));

  // 2. Users (Owner only)
  router.get('/users', requireAuth, requireRole('owner'), asyncHandler(listUsersController));
  router.post('/users', requireAuth, requireRole('owner'), asyncHandler(createUserController));
  router.put('/users/:id', requireAuth, requireRole('owner'), asyncHandler(updateUserController));
  router.delete('/users/:id', requireAuth, requireRole('owner'), asyncHandler(deleteUserController));

  // 3 & 4. Products & Variants
  router.get('/products', requireAuth, asyncHandler(listProductsController));
  router.get('/products/:id', requireAuth, asyncHandler(getProductController));
  router.post('/products', requireAuth, requireRole('owner'), asyncHandler(createProductController));
  router.put('/products/:id', requireAuth, requireRole('owner'), asyncHandler(updateProductController));
  router.delete('/products/:id', requireAuth, requireRole('owner'), asyncHandler(deleteProductController));

  router.get('/products/:productId/variants', requireAuth, asyncHandler(listVariantsController));
  router.post(
    '/products/:productId/variants',
    requireAuth,
    requireRole('owner'),
    asyncHandler(createVariantController),
  );
  router.put('/variants/:id', requireAuth, requireRole('owner'), asyncHandler(updateVariantController));
  router.delete('/variants/:id', requireAuth, requireRole('owner'), asyncHandler(deleteVariantController));

  // 5. Channels
  router.get('/channels', requireAuth, asyncHandler(listChannelsController));
  router.post('/channels', requireAuth, requireRole('owner'), asyncHandler(createChannelController));
  router.put('/channels/:id', requireAuth, requireRole('owner'), asyncHandler(updateChannelController));

  // 6. SKU Mappings & Unmapped SKUs (Owner & Staff per G2)
  router.get('/sku-mappings', requireAuth, asyncHandler(listSkuMappingsController));
  router.post('/sku-mappings', requireAuth, asyncHandler(createSkuMappingController));
  router.put('/sku-mappings/:id', requireAuth, asyncHandler(updateSkuMappingController));
  router.delete('/sku-mappings/:id', requireAuth, asyncHandler(deleteSkuMappingController));

  router.get('/unmapped-skus', requireAuth, asyncHandler(listUnmappedSkusController));
  router.post('/unmapped-skus/:id/resolve', requireAuth, asyncHandler(resolveUnmappedSkuController));

  // 7. Webhook & Webhook Logs
  router.post('/webhook/:channel', requireWebhookKey, asyncHandler(receiveWebhookController));
  router.get(
    '/webhook-logs',
    requireAuth,
    requireRole('owner'),
    asyncHandler(listWebhookLogsController),
  );

  // 8. Orders (Week 7: list, detail, logs; PUT /orders/:id/status reservation wired in Week 8)
  router.get('/orders', requireAuth, asyncHandler(listOrdersController));
  router.get('/orders/:id', requireAuth, asyncHandler(getOrderController));
  router.get('/orders/:id/logs', requireAuth, asyncHandler(getOrderLogsController));

  return router;
}
