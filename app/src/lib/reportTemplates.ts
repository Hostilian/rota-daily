// Structure follows the reports the farm team already sends: water report, phenology report and weekly report.
// Every value here is invented. No real names, farms or measurements belong in this public repo.
import type { Recipe } from './spray';
import type { BloomBlock, BloomStage, BloomWeek, HullSplit } from './bloom';
import type { Device } from './devices';
import type { Reading } from './samples';
import type { WaterSystem } from './water';

// On a phone with the farm's own data every example set below is empty: the farm's records, or nothing, never examples.
const inFarm = Boolean((globalThis as { __rotaFarm?: unknown; __rotaLive?: boolean }).__rotaFarm || (globalThis as { __rotaLive?: boolean }).__rotaLive);

export const demoDevices: Device[] = inFarm ? [] : [
  { id: 'meter-1', name: 'Flow meter', place: 'Cerro', silentHours: 0, batteryPct: 88 },
  { id: 'meter-2', name: 'Flow meter', place: 'Ribeira', silentHours: 0, batteryPct: 74 },
  { id: 'meter-3', name: 'Flow meter', place: 'Moinho', silentHours: 1, batteryPct: 81 },
  { id: 'meter-4', name: 'Flow meter', place: 'Chaparral', silentHours: 0, batteryPct: 92 },
  { id: 'probe-1', name: 'Soil probe', place: 'Cerro', silentHours: 0, batteryPct: 63 },
  { id: 'probe-3', name: 'Soil probe', place: 'Moinho', silentHours: 6, batteryPct: 57 },
  { id: 'station', name: 'Weather station', place: 'Ribeira', silentHours: 0, batteryPct: 12 },
];

// What the team wants to be reminded of when a block reaches a stage. The stages are an example:
// the team and its agronomist decide the list.
export const demoStageReminders: { stage: BloomStage; text: string }[] = inFarm ? [] : [
  { stage: 'C', text: 'Confirm that the beehives are booked' },
  { stage: 'D', text: 'Ask the agronomist about the spray planned for this stage' },
  { stage: 'G', text: 'Walk the rows and look for dry flowers' },
];

const w = (behind: BloomStage, advanced: BloomStage, dominant: BloomStage, flowerPct: number | null = null): BloomWeek => ({ behind, advanced, dominant, flowerPct });

const farmBloom = (globalThis as { __rotaFarm?: { bloom?: { weekStarts: string[]; blocks: BloomBlock[] } | null } }).__rotaFarm?.bloom;
export const demoBloom: { weekStarts: string[]; blocks: BloomBlock[] } = farmBloom ?? (inFarm ? { weekStarts: [], blocks: [] } : {
  weekStarts: ['2027-01-18', '2027-01-25', '2027-02-01', '2027-02-08', '2027-02-15', '2027-02-22'],
  blocks: [
    {
      block: 'Cerro',
      note: 'Nonpareil opened about a week before Monterey. Few flowers left, mostly at the top of the trees.',
      rows: [
        { variety: 'Nonpareil', weeks: [w('A', 'C', 'B'), w('B', 'D', 'C'), w('C', 'F', 'E', 20), w('D', 'G', 'F', 65), w('E', 'H', 'G', 30), w('G', 'H', 'H')] },
        { variety: 'Monterey', weeks: [w('A', 'B', 'A'), w('A', 'C', 'B'), w('B', 'D', 'C'), w('C', 'F', 'E', 25), w('D', 'G', 'F', 70), w('F', 'H', 'G', 15)] },
      ],
    },
    {
      block: 'Ribeira',
      note: 'Bloom was uneven along the lower rows.',
      rows: [
        { variety: 'Nonpareil', weeks: [w('A', 'B', 'B'), w('A', 'D', 'C'), w('B', 'F', 'D', 10), w('C', 'G', 'F', 55), w('E', 'H', 'G', 35), w('F', 'H', 'G', 5)] },
        { variety: 'Carmel', weeks: [w('A', 'A', 'A'), w('A', 'B', 'B'), w('A', 'C', 'B'), w('B', 'E', 'D', 10), w('C', 'F', 'F', 45), w('D', 'G', 'F', 60)] },
      ],
    },
    {
      block: 'Moinho',
      note: 'No visit in the week of 1 February because of rain.',
      rows: [
        { variety: 'Monterey', weeks: [w('A', 'B', 'A'), w('A', 'C', 'B'), null, w('C', 'F', 'E', 30), w('E', 'G', 'F', 75), w('F', 'H', 'G', 20)] },
      ],
    },
  ],
});

const round = (splits: number[]) => ['2027-06-16', '2027-06-23', '2027-06-30'].map((date, i) => ({ date, splitPct: splits[i] }));

export const demoHullSplit: HullSplit[] = inFarm ? [] : [
  { block: 'Cerro', rounds: round([0, 0, 2]) },
  { block: 'Ribeira', rounds: round([0, 0, 0]) },
  { block: 'Moinho', rounds: round([0, 0, 0]) },
  { block: 'Chaparral', rounds: round([0, 0, 0]) },
];

// Water report: flow meter data, four finished weeks per system and the season so far.
const weeks = ['2027-05-31', '2027-06-07', '2027-06-14', '2027-06-21'];
const plan = [290, 305, 315, 320];
const system = (n: number, applied: number[], seasonApplied: number, nitrogenApplied: number): WaterSystem => ({
  id: `S${n}`,
  name: ['Cerro', 'Ribeira', 'Moinho', 'Chaparral'][n - 1],
  weeks: weeks.map((weekStart, i) => ({ weekStart, plan: plan[i], applied: applied[i] })),
  seasonPlan: 2140,
  seasonApplied,
  nitrogen: { plan: 160, applied: nitrogenApplied },
});

// A private build puts the farm's own water report here (see farm.ts); the public build and the tests use the example.
const farmWater = (globalThis as { __rotaFarm?: { water?: { dataUntil: string; systems: WaterSystem[] } } }).__rotaFarm?.water;

export const demoWater = farmWater ?? (inFarm ? { dataUntil: '', systems: [] } : {
  dataUntil: '2027-06-27',
  systems: [
    system(1, [284, 299, 308, 316], 2105, 157),
    system(2, [281, 262, 240, 249], 1855, 131),
    system(3, [296, 312, 333, 371], 2230, 164),
    system(4, [287, 301, 318, 324], 2128, 158),
  ],
});

// Invented spray sheets. In real use the agronomist writes them; codes, products and doses here mean nothing.
export const demoRecipes: Recipe[] = inFarm ? [] : [
  { code: 'T-06', operation: 'Leaf feed', place: 'Chaparral', date: '2027-06-18', hectares: 18, litresPerHa: 1000, doses: [{ productId: 'pb', per1000: 3 }] },
  { code: 'T-07', operation: 'Leaf feed', place: 'Moinho', date: '2027-06-29', hectares: 20, litresPerHa: 800, doses: [{ productId: 'pb', per1000: 3 }] },
  {
    code: 'T-08', operation: 'Spray at the start of hull split', place: 'Cerro', date: '2027-06-30', hectares: 30, litresPerHa: 1000,
    doses: [{ productId: 'pc', per1000: 0.5 }, { productId: 'pa', per1000: 2 }, { productId: 'pb', per1000: 3 }],
  },
];

// Invented lab reports, one per sample. Every lab prints its own ranges, so the range travels with the value.
const v = (...values: number[]) => values.map(value => ({ value }));
const soil = (organic: number[], ph: number[], potassium: number[], salt: number[], boron: Reading['values']): Reading[] => [
  { name: 'Organic matter', unit: '%', low: 1.5, high: 3, values: v(...organic) },
  { name: 'pH', unit: '', low: 6.5, high: 7.8, values: v(...ph) },
  { name: 'Potassium', unit: 'mg/kg', low: 100, high: 200, values: v(...potassium) },
  { name: 'Salt', unit: 'dS/m', low: 0, high: 1.5, values: v(...salt) },
  { name: 'Boron', unit: 'mg/kg', low: 0.5, high: 1.5, values: boron },
];
const leaves = (nitrogen: number, potassium: number, zinc: number, boron: number): Reading[] => [
  { name: 'Nitrogen', unit: '%', low: 2.2, high: 2.7, values: v(nitrogen) },
  { name: 'Potassium', unit: '%', low: 1.4, high: 2, values: v(potassium) },
  { name: 'Zinc', unit: 'mg/kg', low: 15, high: 40, values: v(zinc) },
  { name: 'Boron', unit: 'mg/kg', low: 30, high: 65, values: v(boron) },
];
export const demoLabReports: Record<string, Reading[]> = {
  s1: soil([1.2, 0.9, 0.6], [7.4, 7.6, 7.7], [164, 131, 88], [0.6, 0.7, 0.9], [{ value: 0.7 }, { value: 0.5 }, { value: 0.2, below: true }]),
  s2: leaves(2.1, 1.5, 19, 41),
  s3: leaves(2.4, 1.3, 22, 38),
  s4: leaves(2.5, 1.7, 14, 44),
  s5: soil([1.6, 1.1, 0.7], [7.2, 7.5, 7.9], [178, 140, 104], [0.9, 1.3, 1.8], [{ value: 0.8 }, { value: 0.6 }, { value: 0.5 }]),
};
