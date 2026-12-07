import { ok } from '../utils/errors.js';
import { addChannel, editChannel, getChannels } from '../services/channelService.js';
import {
  addSkuMapping,
  deactivateSkuMapping,
  editSkuMapping,
  getSkuMappings,
  getUnmappedSkus,
  resolveUnmappedSku,
} from '../services/skuMappingService.js';

export async function listChannelsController(_req, res) {
  const data = await getChannels();
  return ok(res, data, 'Danh sách kênh bán');
}

export async function createChannelController(req, res) {
  const data = await addChannel(req.body || {});
  return ok(res, data, 'Tạo kênh bán thành công', 201);
}

export async function updateChannelController(req, res) {
  const data = await editChannel(req.params.id, req.body || {});
  return ok(res, data, 'Cập nhật kênh bán thành công');
}

export async function listSkuMappingsController(req, res) {
  const data = await getSkuMappings(req.query);
  return ok(res, data, 'Danh sách ánh xạ SKU');
}

export async function createSkuMappingController(req, res) {
  const data = await addSkuMapping(req.body || {});
  return ok(res, data, 'Lưu ánh xạ SKU thành công', 201);
}

export async function updateSkuMappingController(req, res) {
  const data = await editSkuMapping(req.params.id, req.body || {});
  return ok(res, data, 'Cập nhật ánh xạ SKU thành công');
}

export async function deleteSkuMappingController(req, res) {
  const data = await deactivateSkuMapping(req.params.id);
  return ok(res, data, 'Đã tắt ánh xạ SKU');
}

export async function listUnmappedSkusController(req, res) {
  const data = await getUnmappedSkus(req.query);
  return ok(res, data, 'Danh sách SKU chưa ánh xạ');
}

export async function resolveUnmappedSkuController(req, res) {
  const data = await resolveUnmappedSku(req.params.id, req.body || {});
  return ok(res, data, 'Xử lý SKU chưa ánh xạ thành công');
}
