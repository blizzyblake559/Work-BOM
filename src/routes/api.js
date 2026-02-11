import { Router } from 'express';
import { getCommodityPrices, updateBaselinePrices } from '../services/priceFetcher.js';
import { calculateAllPrices, getPricingSummary } from '../services/priceCalculator.js';
import {
  loadManualOverrides,
  saveManualOverrides,
  loadMarkups,
  saveMarkups,
  loadPriceHistory,
  loadProductPrices,
} from '../services/priceStorage.js';
import { DEFAULT_MARKUPS, MATERIAL_TYPES, FORMS } from '../config/materials.js';

const router = Router();

/**
 * GET /api/prices
 * Returns all calculated product prices.
 */
router.get('/prices', async (req, res) => {
  try {
    const commodityPrices = await getCommodityPrices();
    const prices = calculateAllPrices(commodityPrices);
    const summary = getPricingSummary(prices);

    res.json({
      success: true,
      commoditySource: commodityPrices.source,
      commoditySourceDetail: commodityPrices.sourceDetail,
      confidence: commodityPrices.confidence,
      lastFetched: commodityPrices.fetchedAt,
      summary,
      prices,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/prices/refresh
 * Force-refresh commodity prices from live sources.
 */
router.post('/prices/refresh', async (req, res) => {
  try {
    const commodityPrices = await getCommodityPrices(true);
    const prices = calculateAllPrices(commodityPrices);
    const summary = getPricingSummary(prices);

    res.json({
      success: true,
      message: 'Prices refreshed',
      commoditySource: commodityPrices.source,
      commoditySourceDetail: commodityPrices.sourceDetail,
      confidence: commodityPrices.confidence,
      lastFetched: commodityPrices.fetchedAt,
      summary,
      prices,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/markups
 * Returns current markup percentages.
 */
router.get('/markups', (req, res) => {
  const markups = loadMarkups() || DEFAULT_MARKUPS;
  res.json({ success: true, markups });
});

/**
 * POST /api/markups
 * Update markup percentages.
 * Body: { carbon_steel: 25, stainless_steel: 30 }
 */
router.post('/markups', (req, res) => {
  const { carbon_steel, stainless_steel } = req.body;
  const markups = {
    carbon_steel: typeof carbon_steel === 'number' ? carbon_steel : DEFAULT_MARKUPS.carbon_steel,
    stainless_steel: typeof stainless_steel === 'number' ? stainless_steel : DEFAULT_MARKUPS.stainless_steel,
  };
  saveMarkups(markups);
  res.json({ success: true, markups });
});

/**
 * GET /api/overrides
 * Returns manual price overrides.
 */
router.get('/overrides', (req, res) => {
  const overrides = loadManualOverrides();
  res.json({ success: true, overrides });
});

/**
 * POST /api/overrides
 * Set a manual price override for a specific product.
 * Body: { key: "carbon_steel_a36_sheet", pricePerLb: 0.55 }
 */
router.post('/overrides', (req, res) => {
  const { key, pricePerLb } = req.body;
  if (!key || typeof pricePerLb !== 'number') {
    return res.status(400).json({ success: false, error: 'key and pricePerLb (number) required' });
  }
  const overrides = loadManualOverrides();
  overrides[key] = pricePerLb;
  saveManualOverrides(overrides);
  res.json({ success: true, overrides });
});

/**
 * DELETE /api/overrides/:key
 * Remove a manual price override.
 */
router.delete('/overrides/:key', (req, res) => {
  const { key } = req.params;
  const overrides = loadManualOverrides();
  delete overrides[key];
  saveManualOverrides(overrides);
  res.json({ success: true, overrides });
});

/**
 * POST /api/commodity-prices
 * Manually update baseline commodity prices.
 * Body: { hrc_per_lb: 0.40, nickel_per_lb: 8.00, ... }
 */
router.post('/commodity-prices', (req, res) => {
  const allowed = [
    'hrc_per_lb', 'crc_per_lb', 'nickel_per_lb',
    'chromium_per_lb', 'molybdenum_per_lb',
    'stainless_304_base_per_lb',
  ];
  const updates = {};
  for (const field of allowed) {
    if (typeof req.body[field] === 'number') {
      updates[field] = req.body[field];
    }
  }
  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ success: false, error: 'No valid price fields provided' });
  }
  const updated = updateBaselinePrices(updates);
  res.json({ success: true, commodityPrices: updated });
});

/**
 * GET /api/history
 * Returns price history for trend display.
 */
router.get('/history', (req, res) => {
  const history = loadPriceHistory();
  res.json({ success: true, history });
});

/**
 * GET /api/materials
 * Returns material type and form definitions for the frontend.
 */
router.get('/materials', (req, res) => {
  res.json({
    success: true,
    materialTypes: MATERIAL_TYPES,
    forms: FORMS,
  });
});

export default router;
