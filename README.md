# Metal Pricing Aggregator

A web-based metal material pricing tool for manufacturing quoting. Aggregates pricing for carbon steel and stainless steel across sheet, plate, bar, and tube forms.

Built for California-based fabrication/manufacturing shops that need current material pricing for job quoting.

## Quick Start

```bash
npm install
npm start
```

Then open http://localhost:3000 in your browser.

## Features

- **Material Coverage**: Carbon/Mild Steel (A36, 1018, 1045, A569) and Stainless Steel (304, 304L, 316, 316L, 430)
- **All Forms**: Sheet, Plate, Bar/Flat Stock, Tube/Pipe
- **Per-Gauge Pricing**: Sheet and plate pricing broken down by gauge/thickness with thickness multipliers
- **Configurable Markup**: Set markup % per material type to see both cost and sell price
- **Manual Overrides**: Override any calculated price with actual supplier quotes
- **Commodity Inputs**: Enter current HRC, nickel, chromium, molybdenum prices from published indices
- **California Regional Adjustment**: 8% West Coast freight premium built in
- **Weekly Auto-Refresh**: Scheduled price updates every Monday at 6 AM
- **Price History**: Tracks pricing over time for trend analysis

## Pricing Model

Prices are calculated using this formula:

```
Product $/lb = Base Commodity Price
             x Grade Premium
             x Form Premium
             x Thickness Multiplier (sheet/plate)
             x Regional Factor (1.08 for California)
```

**Carbon Steel**: Based on Hot Rolled Coil (HRC) benchmark pricing.

**Stainless Steel**: Uses a surcharge model based on nickel, chromium, and molybdenum composition per grade (e.g., 304 = 8% Ni, 18% Cr).

## Data Sources

The app uses a multi-source strategy:

1. **Live APIs** (optional): Set `METALS_API_KEY` or `METAL_PRICE_API_KEY` env vars for live commodity data from metals-api.com or metalpriceapi.com
2. **Manual Input**: Enter commodity prices from your suppliers or published indices (AMM, Platts, CRU, Steel Benchmarker)
3. **Baseline Estimates**: Built-in industry benchmark prices as a starting point

For the most accurate quoting, enter real prices from your metal service center quotes in the Commodity Inputs tab.

## Environment Variables

| Variable | Description |
|----------|-------------|
| `PORT` | Server port (default: 3000) |
| `METALS_API_KEY` | API key for metals-api.com (free tier: 50 req/month) |
| `METAL_PRICE_API_KEY` | API key for metalpriceapi.com |

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/prices` | Get all calculated product prices |
| POST | `/api/prices/refresh` | Force refresh from live sources |
| GET | `/api/markups` | Get markup percentages |
| POST | `/api/markups` | Update markup percentages |
| GET | `/api/overrides` | Get manual price overrides |
| POST | `/api/overrides` | Set a price override |
| DELETE | `/api/overrides/:key` | Remove a price override |
| POST | `/api/commodity-prices` | Update base commodity prices |
| GET | `/api/history` | Get price history |
| GET | `/api/materials` | Get material/form definitions |

## Project Structure

```
src/
  server.js                  - Express server + scheduled updates
  config/
    materials.js             - Material/grade/form definitions and formulas
  services/
    priceFetcher.js          - Multi-source commodity price fetching
    priceCalculator.js       - Price derivation engine
    priceStorage.js          - JSON file persistence
  routes/
    api.js                   - REST API endpoints
  public/
    index.html               - Dashboard UI
    css/styles.css            - Styling
    js/dashboard.js           - Frontend logic
  data/                      - Runtime price data (gitignored)
```

## License

MIT
