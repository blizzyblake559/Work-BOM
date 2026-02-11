/**
 * Price calculation engine.
 *
 * Converts commodity/base metal prices into finished product prices ($/lb)
 * for every combination of:
 *   Material Type (carbon steel, stainless steel)
 *   x Grade (A36, 304, 316, etc.)
 *   x Form (sheet, plate, bar, tube)
 *
 * Pricing formula:
 *   Product $/lb = BaseCommodity$/lb
 *                  x GradePremium
 *                  x FormPremium
 *                  x ThicknessMultiplier (for sheet/plate)
 *                  x RegionalFactor (California)
 *
 * Stainless steel uses a surcharge model:
 *   Base$/lb = BaseMeltCost + Surcharge(Ni, Cr, Mo) + ConversionCost
 */

import {
  MATERIAL_TYPES,
  FORMS,
  REGIONAL_FACTOR,
  getThicknessMultiplier,
  DEFAULT_MARKUPS,
  STAINLESS_COMPOSITION,
} from '../config/materials.js';

import {
  loadManualOverrides,
  loadMarkups,
  saveProductPrices,
  appendPriceHistory,
} from './priceStorage.js';

/**
 * Calculate the base $/lb for a material type from commodity prices.
 */
function getBasePricePerLb(materialTypeId, commodityPrices) {
  if (materialTypeId === 'carbon_steel') {
    // Use HRC as the base price for carbon steel
    return commodityPrices.hrc_per_lb || 0.38;
  }

  if (materialTypeId === 'stainless_steel') {
    // Use the stainless 304 base price
    return commodityPrices.stainless_304_base_per_lb || 1.35;
  }

  return 0;
}

/**
 * Calculate stainless surcharge for a specific grade based on alloy composition
 * and current commodity metal prices.
 */
function calculateStainlessSurcharge(gradeId, commodityPrices) {
  const composition = STAINLESS_COMPOSITION[gradeId];
  if (!composition) return 0;

  const nickelCost = (commodityPrices.nickel_per_lb || 7.50) * composition.nickel;
  const chromiumCost = (commodityPrices.chromium_per_lb || 1.80) * composition.chromium;
  const molyCost = (commodityPrices.molybdenum_per_lb || 20.00) * composition.molybdenum;

  return nickelCost + chromiumCost + molyCost;
}

/**
 * Calculate all product prices from commodity prices.
 *
 * Returns an object keyed by "{materialType}_{grade}_{form}" with $/lb values.
 */
export function calculateAllPrices(commodityPrices) {
  const prices = {};
  const overrides = loadManualOverrides();
  const markups = loadMarkups() || DEFAULT_MARKUPS;

  for (const [materialId, material] of Object.entries(MATERIAL_TYPES)) {
    const basePrice = getBasePricePerLb(materialId, commodityPrices);

    for (const grade of material.grades) {
      const gradePremium = material.gradePremiums[grade.id] || 1.0;

      // For stainless, add the alloy surcharge
      let gradeBasePrice;
      if (materialId === 'stainless_steel') {
        const surcharge = calculateStainlessSurcharge(grade.id, commodityPrices);
        gradeBasePrice = basePrice * gradePremium + surcharge;
      } else {
        gradeBasePrice = basePrice * gradePremium;
      }

      for (const [formId, form] of Object.entries(FORMS)) {
        const formPremium = form.premiums[materialId] || 1.0;
        const key = `${materialId}_${grade.id}_${formId}`;

        // Base product price before regional adjustment
        let pricePerLb = gradeBasePrice * formPremium;

        // Apply regional factor (California premium)
        pricePerLb *= REGIONAL_FACTOR;

        // Check for manual override
        if (overrides[key] !== undefined && overrides[key] !== null) {
          pricePerLb = overrides[key];
        }

        // Calculate markup price
        const markupPct = markups[materialId] ?? DEFAULT_MARKUPS[materialId] ?? 0;
        const sellPricePerLb = pricePerLb * (1 + markupPct / 100);

        prices[key] = {
          key,
          materialType: materialId,
          materialName: material.name,
          grade: grade.id,
          gradeName: grade.name,
          gradeDescription: grade.description,
          form: formId,
          formName: form.name,
          basePricePerLb: round(gradeBasePrice, 4),
          formPremium,
          regionalFactor: REGIONAL_FACTOR,
          costPerLb: round(pricePerLb, 4),
          markupPct,
          sellPricePerLb: round(sellPricePerLb, 4),
          isOverride: overrides[key] !== undefined,
          // Additional detail for sheet/plate: per-gauge pricing
          ...(form.gauges ? {
            gauges: form.gauges.map(g => {
              const thickMult = getThicknessMultiplier(g.thickness);
              const gaugeCost = round(pricePerLb * thickMult, 4);
              const gaugeSell = round(gaugeCost * (1 + markupPct / 100), 4);
              return {
                ...g,
                thicknessMultiplier: thickMult,
                costPerLb: gaugeCost,
                sellPricePerLb: gaugeSell,
              };
            }),
          } : {}),
        };
      }
    }
  }

  // Save calculated prices
  saveProductPrices(prices);

  // Append to price history (summary for trending)
  const historyEntry = {
    hrc: commodityPrices.hrc_per_lb,
    nickel: commodityPrices.nickel_per_lb,
    carbon_sheet_a36: prices.carbon_steel_a36_sheet?.costPerLb,
    stainless_sheet_304: prices.stainless_steel_304_sheet?.costPerLb,
    source: commodityPrices.source,
  };
  appendPriceHistory(historyEntry);

  return prices;
}

/**
 * Get a pricing summary organized by material type and form
 * for the dashboard display.
 */
export function getPricingSummary(prices) {
  const summary = {};

  for (const [materialId, material] of Object.entries(MATERIAL_TYPES)) {
    summary[materialId] = {
      name: material.name,
      grades: {},
    };

    for (const grade of material.grades) {
      summary[materialId].grades[grade.id] = {
        name: grade.name,
        description: grade.description,
        forms: {},
      };

      for (const [formId, form] of Object.entries(FORMS)) {
        const key = `${materialId}_${grade.id}_${formId}`;
        const priceData = prices[key];
        if (priceData) {
          summary[materialId].grades[grade.id].forms[formId] = {
            name: form.name,
            costPerLb: priceData.costPerLb,
            sellPricePerLb: priceData.sellPricePerLb,
            markupPct: priceData.markupPct,
            isOverride: priceData.isOverride,
            gauges: priceData.gauges,
          };
        }
      }
    }
  }

  return summary;
}

function round(num, decimals) {
  return Math.round(num * Math.pow(10, decimals)) / Math.pow(10, decimals);
}
