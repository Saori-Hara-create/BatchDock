import { ok } from '../utils/errors.js';
import {
  addProduct,
  addProductVariant,
  editProduct,
  editVariant,
  getProductDetail,
  getProducts,
  getProductVariants,
  removeProduct,
  removeVariant,
} from '../services/productService.js';

export async function listProductsController(req, res) {
  const { rows, pagination } = await getProducts(req.query);
  return ok(res, rows, 'Danh sách sản phẩm', 200, pagination);
}

export async function getProductController(req, res) {
  const data = await getProductDetail(req.params.id, req.user.role);
  return ok(res, data, 'Chi tiết sản phẩm');
}

export async function createProductController(req, res) {
  const data = await addProduct(req.body || {});
  return ok(res, data, 'Tạo sản phẩm thành công', 201);
}

export async function updateProductController(req, res) {
  const data = await editProduct(req.params.id, req.body || {});
  return ok(res, data, 'Cập nhật sản phẩm thành công');
}

export async function deleteProductController(req, res) {
  const data = await removeProduct(req.params.id);
  return ok(res, data, 'Đã vô hiệu hóa sản phẩm');
}

export async function listVariantsController(req, res) {
  const data = await getProductVariants(req.params.productId, req.user.role);
  return ok(res, data, 'Danh sách biến thể sản phẩm');
}

export async function createVariantController(req, res) {
  const data = await addProductVariant(req.params.productId, req.body || {});
  return ok(res, data, 'Tạo biến thể sản phẩm thành công', 201);
}

export async function updateVariantController(req, res) {
  const data = await editVariant(req.params.id, req.body || {});
  return ok(res, data, 'Cập nhật biến thể sản phẩm thành công');
}

export async function deleteVariantController(req, res) {
  const data = await removeVariant(req.params.id);
  return ok(res, data, 'Đã vô hiệu hóa biến thể sản phẩm');
}
