import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readJson(filename) {
  const filePath = path.join(DATA_DIR, filename);
  if (!fs.existsSync(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  } catch {
    return null;
  }
}

function writeJson(filename, data) {
  ensureDataDir();
  const filePath = path.join(DATA_DIR, filename);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

// --- Commodity Prices ---

export function saveCommodityPrices(prices) {
  writeJson('commodity_prices.json', {
    ...prices,
    fetchedAt: new Date().toISOString(),
  });
}

export function loadCommodityPrices() {
  return readJson('commodity_prices.json');
}

// --- Calculated Product Prices ---

export function saveProductPrices(prices) {
  writeJson('product_prices.json', {
    prices,
    calculatedAt: new Date().toISOString(),
  });
}

export function loadProductPrices() {
  return readJson('product_prices.json');
}

// --- Manual Price Overrides ---

export function saveManualOverrides(overrides) {
  writeJson('manual_overrides.json', {
    overrides,
    updatedAt: new Date().toISOString(),
  });
}

export function loadManualOverrides() {
  const data = readJson('manual_overrides.json');
  return data ? data.overrides : {};
}

// --- Markup Configuration ---

export function saveMarkups(markups) {
  writeJson('markups.json', {
    markups,
    updatedAt: new Date().toISOString(),
  });
}

export function loadMarkups() {
  const data = readJson('markups.json');
  return data ? data.markups : null;
}

// --- Price History ---

export function appendPriceHistory(entry) {
  const history = readJson('price_history.json') || { entries: [] };
  history.entries.push({
    ...entry,
    timestamp: new Date().toISOString(),
  });
  // Keep last 52 weeks of history (weekly updates)
  if (history.entries.length > 52) {
    history.entries = history.entries.slice(-52);
  }
  writeJson('price_history.json', history);
}

export function loadPriceHistory() {
  const data = readJson('price_history.json');
  return data ? data.entries : [];
}
