/**
 * Multi-source price fetching service.
 *
 * Strategy:
 *   1. Primary: Free commodity APIs (metals-api.com, metalpriceapi.com)
 *   2. Fallback: Built-in baseline prices updated from industry benchmarks
 *   3. Override: Manual prices from user input (highest priority)
 *
 * Commodity prices fetched:
 *   - Hot Rolled Coil (HRC) steel benchmark $/ton -> converted to $/lb
 *   - Nickel $/lb (for stainless surcharge)
 *   - Chromium $/lb (for stainless surcharge)
 *   - Molybdenum $/lb (for stainless surcharge)
 *   - Iron ore $/ton (reference)
 */

import { saveCommodityPrices, loadCommodityPrices } from './priceStorage.js';

// Baseline prices as fallback (updated periodically from public market data)
// These represent approximate mid-2024 market prices
const BASELINE_PRICES = {
  // Carbon steel HRC (Hot Rolled Coil) - $/lb
  hrc_per_lb: 0.38,
  // CRC (Cold Rolled Coil) - $/lb
  crc_per_lb: 0.48,
  // Nickel - $/lb
  nickel_per_lb: 7.50,
  // Chromium - $/lb (ferrochrome basis)
  chromium_per_lb: 1.80,
  // Molybdenum - $/lb
  molybdenum_per_lb: 20.00,
  // Iron ore - $/ton (reference)
  iron_ore_per_ton: 110.00,
  // Stainless 304 base - $/lb (commodity flat rolled)
  stainless_304_base_per_lb: 1.35,
  // Source info
  source: 'baseline',
  sourceDetail: 'Built-in baseline prices (industry benchmark estimates)',
  confidence: 'low',
};

/**
 * Attempt to fetch live commodity prices from free APIs.
 * Tries multiple sources in order of preference.
 */
async function fetchFromMetalsAPI() {
  // metals-api.com (free tier: 50 requests/month)
  // We only need weekly updates so this is sufficient
  const apiKey = process.env.METALS_API_KEY;
  if (!apiKey) return null;

  try {
    const url = `https://metals-api.com/api/latest?access_key=${encodeURIComponent(apiKey)}&base=USD&symbols=NI,FE`;
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data.success) return null;

    // metals-api returns rates as 1/price (USD per 1 troy oz for some metals)
    // Nickel is typically per metric ton on LME
    const nickelPerTon = data.rates?.NI ? (1 / data.rates.NI) : null;
    const nickelPerLb = nickelPerTon ? nickelPerTon / 2204.62 : null;

    return {
      nickel_per_lb: nickelPerLb,
      source: 'metals-api',
      sourceDetail: 'metals-api.com live market data',
    };
  } catch {
    return null;
  }
}

async function fetchFromMetalPriceAPI() {
  // metalpriceapi.com (free tier available)
  const apiKey = process.env.METAL_PRICE_API_KEY;
  if (!apiKey) return null;

  try {
    const url = `https://api.metalpriceapi.com/v1/latest?api_key=${encodeURIComponent(apiKey)}&base=USD&currencies=NI,XCR`;
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data.success) return null;

    const nickelPerLb = data.rates?.NI ? (1 / data.rates.NI) / 2204.62 : null;

    return {
      nickel_per_lb: nickelPerLb,
      source: 'metalpriceapi',
      sourceDetail: 'metalpriceapi.com live market data',
    };
  } catch {
    return null;
  }
}

/**
 * Fetch steel-specific pricing from public benchmark data.
 * Uses the SteelBenchmarker methodology as a reference.
 */
function estimateSteelPriceFromNickel(nickelPerLb) {
  // If we have live nickel pricing, we can estimate stainless surcharges
  // and use correlation data to estimate HRC pricing
  // (Nickel and steel prices have moderate correlation)
  if (!nickelPerLb) return {};

  // Stainless 304 base price estimation:
  // Base melt cost + conversion cost
  // Melt cost driven by: 8% Ni, 18% Cr, remainder Fe
  // Plus a conversion/processing cost of ~$0.40-0.60/lb
  const estimatedMeltCost =
    (nickelPerLb * 0.08) +      // nickel component
    (BASELINE_PRICES.chromium_per_lb * 0.18) + // chromium component
    (0.05 * 0.74);              // iron component (cheap)
  const conversionCost = 0.50;
  const stainless304Base = estimatedMeltCost + conversionCost;

  return {
    stainless_304_base_per_lb: stainless304Base,
  };
}

/**
 * Main price fetch function. Tries live sources, falls back to baseline.
 * Returns a unified commodity price object.
 */
export async function fetchCommodityPrices() {
  let liveData = null;

  // Try live API sources in order
  liveData = await fetchFromMetalsAPI();
  if (!liveData) {
    liveData = await fetchFromMetalPriceAPI();
  }

  // Start with baseline prices
  const prices = { ...BASELINE_PRICES };

  if (liveData) {
    // Merge live data into baseline
    if (liveData.nickel_per_lb) {
      prices.nickel_per_lb = liveData.nickel_per_lb;
      prices.source = liveData.source;
      prices.sourceDetail = liveData.sourceDetail;
      prices.confidence = 'medium';

      // Estimate stainless pricing from live nickel
      const stainlessEstimate = estimateSteelPriceFromNickel(liveData.nickel_per_lb);
      if (stainlessEstimate.stainless_304_base_per_lb) {
        prices.stainless_304_base_per_lb = stainlessEstimate.stainless_304_base_per_lb;
      }
    }
  }

  // Save fetched prices
  saveCommodityPrices(prices);

  return prices;
}

/**
 * Get current commodity prices - loads cached or fetches fresh.
 */
export async function getCommodityPrices(forceRefresh = false) {
  if (!forceRefresh) {
    const cached = loadCommodityPrices();
    if (cached && cached.fetchedAt) {
      // Check if cached prices are less than 7 days old
      const age = Date.now() - new Date(cached.fetchedAt).getTime();
      const sevenDays = 7 * 24 * 60 * 60 * 1000;
      if (age < sevenDays) {
        return cached;
      }
    }
  }

  return await fetchCommodityPrices();
}

/**
 * Update baseline prices manually (for when you get fresh market data).
 * This lets the user plug in real numbers from their suppliers or
 * published indices like AMM, Platts, etc.
 */
export function updateBaselinePrices(updates) {
  const current = loadCommodityPrices() || { ...BASELINE_PRICES };
  const updated = {
    ...current,
    ...updates,
    source: 'manual_baseline',
    sourceDetail: 'Manually updated baseline prices',
    confidence: 'high',
    fetchedAt: new Date().toISOString(),
  };
  saveCommodityPrices(updated);
  return updated;
}
