import { runShopeeSimulator } from './shopee.js';
import { runLazadaSimulator } from './lazada.js';
import { runTiktokSimulator } from './tiktok.js';

async function main() {
  console.log('=== BatchDock Simulators: Shopee + Lazada + TikTok Shop ===');
  await runShopeeSimulator();
  await runLazadaSimulator();
  await runTiktokSimulator();
  console.log('=== All 3 simulators completed ===');
}

main().catch((err) => {
  console.error('[run-all] Failed:', err.message);
  process.exit(1);
});
