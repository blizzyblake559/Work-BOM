/**
 * Material definitions for the metal pricing aggregator.
 *
 * Covers Carbon/Mild Steel and Stainless Steel in forms:
 * Sheet, Plate, Bar/Flat Stock, Tube/Pipe
 *
 * Weight densities:
 *   Carbon Steel:    0.2836 lb/in³  (490 lb/ft³)
 *   Stainless Steel: 0.289  lb/in³  (499 lb/ft³) for 304
 *                    0.290  lb/in³  (501 lb/ft³) for 316
 */

// Standard sheet/plate gauges and thicknesses (inches)
export const GAUGES = {
  sheet: [
    { gauge: 28, thickness: 0.0149, label: '28 ga' },
    { gauge: 26, thickness: 0.0179, label: '26 ga' },
    { gauge: 24, thickness: 0.0239, label: '24 ga' },
    { gauge: 22, thickness: 0.0299, label: '22 ga' },
    { gauge: 20, thickness: 0.0359, label: '20 ga' },
    { gauge: 18, thickness: 0.0478, label: '18 ga' },
    { gauge: 16, thickness: 0.0598, label: '16 ga' },
    { gauge: 14, thickness: 0.0747, label: '14 ga' },
    { gauge: 12, thickness: 0.1046, label: '12 ga' },
    { gauge: 11, thickness: 0.1196, label: '11 ga' },
    { gauge: 10, thickness: 0.1345, label: '10 ga' },
    { gauge: 7,  thickness: 0.1793, label: '7 ga' },
  ],
  plate: [
    { thickness: 0.1875, label: '3/16"' },
    { thickness: 0.250,  label: '1/4"' },
    { thickness: 0.3125, label: '5/16"' },
    { thickness: 0.375,  label: '3/8"' },
    { thickness: 0.500,  label: '1/2"' },
    { thickness: 0.625,  label: '5/8"' },
    { thickness: 0.750,  label: '3/4"' },
    { thickness: 1.000,  label: '1"' },
    { thickness: 1.250,  label: '1-1/4"' },
    { thickness: 1.500,  label: '1-1/2"' },
    { thickness: 2.000,  label: '2"' },
  ],
};

// Standard sheet sizes (inches)
export const STANDARD_SHEET_SIZES = [
  { width: 48, length: 96,  label: "4' x 8'" },
  { width: 48, length: 120, label: "4' x 10'" },
  { width: 48, length: 144, label: "4' x 12'" },
  { width: 60, length: 120, label: "5' x 10'" },
  { width: 60, length: 144, label: "5' x 12'" },
];

// Material type definitions
export const MATERIAL_TYPES = {
  carbon_steel: {
    id: 'carbon_steel',
    name: 'Carbon/Mild Steel',
    density: 0.2836, // lb/in³
    grades: [
      { id: 'a36',  name: 'A36',  description: 'Structural steel' },
      { id: '1018', name: '1018', description: 'Cold rolled, general purpose' },
      { id: '1045', name: '1045', description: 'Medium carbon, higher strength' },
      { id: 'a569', name: 'A569', description: 'Hot rolled, commercial quality' },
    ],
    // Premium multipliers relative to base HRC price per grade
    gradePremiums: {
      a36:  1.00,  // baseline
      '1018': 1.08, // ~8% premium over A36
      '1045': 1.15, // ~15% premium
      a569: 0.98,  // slightly below A36
    },
  },
  stainless_steel: {
    id: 'stainless_steel',
    name: 'Stainless Steel',
    density: 0.289, // lb/in³ (average)
    grades: [
      { id: '304',  name: '304',  description: 'Most common, 18/8 (18% Cr, 8% Ni)' },
      { id: '304L', name: '304L', description: 'Low carbon 304' },
      { id: '316',  name: '316',  description: 'Marine grade, 2-3% Molybdenum' },
      { id: '316L', name: '316L', description: 'Low carbon 316' },
      { id: '430',  name: '430',  description: 'Ferritic, lower cost, magnetic' },
    ],
    // Stainless pricing uses base + surcharge model
    // These are relative multipliers applied to the calculated stainless base price
    gradePremiums: {
      '304':  1.00,
      '304L': 1.03,
      '316':  1.30, // ~30% more due to molybdenum
      '316L': 1.33,
      '430':  0.70, // significantly cheaper, no nickel
    },
  },
};

// Form definitions with processing premiums (multiplier on base $/lb)
export const FORMS = {
  sheet: {
    id: 'sheet',
    name: 'Sheet',
    description: 'Thin gauge material (28ga - 7ga)',
    // Processing premium multiplier over base commodity price
    premiums: {
      carbon_steel: 1.35,     // sheet processing adds ~35% over HRC
      stainless_steel: 1.20,  // stainless sheet premium
    },
    gauges: GAUGES.sheet,
  },
  plate: {
    id: 'plate',
    name: 'Plate',
    description: 'Thick material (3/16" and up)',
    premiums: {
      carbon_steel: 1.25,     // plate processing adds ~25% over HRC
      stainless_steel: 1.15,
    },
    gauges: GAUGES.plate,
  },
  bar: {
    id: 'bar',
    name: 'Bar / Flat Stock',
    description: 'Flat bar, round bar, square bar, angle, channel',
    premiums: {
      carbon_steel: 1.45,     // bar products carry higher conversion premium
      stainless_steel: 1.35,
    },
    shapes: [
      { id: 'flat_bar',   name: 'Flat Bar' },
      { id: 'round_bar',  name: 'Round Bar' },
      { id: 'square_bar', name: 'Square Bar' },
      { id: 'angle',      name: 'Angle' },
      { id: 'channel',    name: 'Channel' },
    ],
  },
  tube: {
    id: 'tube',
    name: 'Tube / Pipe',
    description: 'Round tube, square tube, rectangular tube, pipe',
    premiums: {
      carbon_steel: 1.55,     // tube mill conversion is highest
      stainless_steel: 1.45,
    },
    shapes: [
      { id: 'round_tube', name: 'Round Tube' },
      { id: 'square_tube', name: 'Square Tube' },
      { id: 'rect_tube',  name: 'Rectangular Tube' },
      { id: 'pipe',        name: 'Pipe (Schedule)' },
    ],
  },
};

// Regional adjustment factor for California
// West Coast typically pays a premium due to freight from eastern mills
export const REGIONAL_FACTOR = 1.08; // ~8% California premium

// Thickness-based price adjustments (thinner = more expensive per lb to process)
// Applied as a multiplier to the per-lb price
export function getThicknessMultiplier(thicknessInches) {
  if (thicknessInches < 0.020) return 1.25;  // very thin gauges
  if (thicknessInches < 0.035) return 1.15;
  if (thicknessInches < 0.060) return 1.08;
  if (thicknessInches < 0.105) return 1.03;
  if (thicknessInches < 0.190) return 1.00;  // baseline
  if (thicknessInches < 0.500) return 0.98;  // plate starts getting cheaper per lb
  if (thicknessInches < 1.000) return 0.95;
  return 0.92; // heavy plate
}

// Default markup percentages per material type
export const DEFAULT_MARKUPS = {
  carbon_steel: 25,    // 25% markup
  stainless_steel: 30, // 30% markup
};

// Stainless steel surcharge formula components
// The surcharge is calculated from base metal prices (nickel, chrome, moly)
export const STAINLESS_COMPOSITION = {
  '304':  { nickel: 0.08, chromium: 0.18, molybdenum: 0.00, iron: 0.74 },
  '304L': { nickel: 0.08, chromium: 0.18, molybdenum: 0.00, iron: 0.74 },
  '316':  { nickel: 0.10, chromium: 0.16, molybdenum: 0.02, iron: 0.72 },
  '316L': { nickel: 0.10, chromium: 0.16, molybdenum: 0.02, iron: 0.72 },
  '430':  { nickel: 0.00, chromium: 0.17, molybdenum: 0.00, iron: 0.83 },
};
