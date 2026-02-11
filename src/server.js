import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import cron from 'node-cron';
import apiRoutes from './routes/api.js';
import { getCommodityPrices } from './services/priceFetcher.js';
import { calculateAllPrices } from './services/priceCalculator.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(__dirname, 'public');
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static(publicDir));

// API routes
app.use('/api', apiRoutes);

// Serve the dashboard for all non-API routes
app.get('/', (req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'));
});

// Initialize prices on startup
async function initPrices() {
  try {
    console.log('Initializing commodity prices...');
    const commodityPrices = await getCommodityPrices();
    calculateAllPrices(commodityPrices);
    console.log(`Prices loaded (source: ${commodityPrices.source})`);
  } catch (err) {
    console.error('Failed to initialize prices:', err.message);
    console.log('The app will still work - prices can be entered manually.');
  }
}

// Schedule weekly price refresh (every Monday at 6:00 AM)
cron.schedule('0 6 * * 1', async () => {
  console.log('Running scheduled weekly price refresh...');
  try {
    const commodityPrices = await getCommodityPrices(true);
    calculateAllPrices(commodityPrices);
    console.log('Weekly price refresh complete.');
  } catch (err) {
    console.error('Scheduled price refresh failed:', err.message);
  }
});

app.listen(PORT, async () => {
  console.log(`\n  Metal Pricing Aggregator`);
  console.log(`  ========================`);
  console.log(`  Dashboard: http://localhost:${PORT}`);
  console.log(`  API:       http://localhost:${PORT}/api/prices`);
  console.log(`\n  Weekly auto-refresh: Mondays at 6:00 AM`);
  console.log(`  Set METALS_API_KEY or METAL_PRICE_API_KEY env vars for live data.\n`);
  await initPrices();
});
