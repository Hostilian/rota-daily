// Structure follows the reports the farm team already sends: water report, phenology report and weekly report.
// Every value here is invented. No real names, farms or measurements belong in this public repo.
import type { Recipe } from './spray';
import type { BloomBlock, BloomStage, BloomWeek, HullSplit } from './bloom';
import type { Device } from './devices';
import type { WaterSystem } from './water';

export const demoDevices: Device[] = [
  { id: 'meter-1', name: 'Flow meter', place: 'System 1', silentHours: 0, batteryPct: 88 },
  { id: 'meter-2', name: 'Flow meter', place: 'System 2', silentHours: 0, batteryPct: 74 },
  { id: 'meter-3', name: 'Flow meter', place: 'System 3', silentHours: 1, batteryPct: 81 },
  { id: 'probe-1', name: 'Soil probe', place: 'Block 01', silentHours: 0, batteryPct: 63 },
  { id: 'probe-3', name: 'Soil probe', place: 'Block 03', silentHours: 6, batteryPct: 57 },
  { id: 'station', name: 'Weather station', place: 'Block 02', silentHours: 0, batteryPct: 12 },
];

// What the team wants to be reminded of when a block reaches a stage. The stages are an example:
// the team and its agronomist decide the list.
export const demoStageReminders: { stage: BloomStage; text: string }[] = [
  { stage: 'C', text: 'Confirm that the beehives are booked' },
  { stage: 'D', text: 'Ask the agronomist about the spray planned for this stage' },
  { stage: 'G', text: 'Walk the rows and look for dry flowers' },
];

const w = (behind: BloomStage, advanced: BloomStage, dominant: BloomStage, flowerPct: number | null = null): BloomWeek => ({ behind, advanced, dominant, flowerPct });

export const demoBloom: { weekStarts: string[]; blocks: BloomBlock[] } = {
  weekStarts: ['2027-01-18', '2027-01-25', '2027-02-01', '2027-02-08', '2027-02-15', '2027-02-22'],
  blocks: [
    {
      block: 'Block 01',
      note: 'Variety X opened about a week before Variety Y. Few flowers left, mostly at the top of the trees.',
      rows: [
        { variety: 'Variety X', weeks: [w('A', 'C', 'B'), w('B', 'D', 'C'), w('C', 'F', 'E', 20), w('D', 'G', 'F', 65), w('E', 'H', 'G', 30), w('G', 'H', 'H')] },
        { variety: 'Variety Y', weeks: [w('A', 'B', 'A'), w('A', 'C', 'B'), w('B', 'D', 'C'), w('C', 'F', 'E', 25), w('D', 'G', 'F', 70), w('F', 'H', 'G', 15)] },
      ],
    },
    {
      block: 'Block 02',
      note: 'Bloom was uneven along the lower rows.',
      rows: [
        { variety: 'Variety X', weeks: [w('A', 'B', 'B'), w('A', 'D', 'C'), w('B', 'F', 'D', 10), w('C', 'G', 'F', 55), w('E', 'H', 'G', 35), w('F', 'H', 'G', 5)] },
        { variety: 'Variety Z', weeks: [w('A', 'A', 'A'), w('A', 'B', 'B'), w('A', 'C', 'B'), w('B', 'E', 'D', 10), w('C', 'F', 'F', 45), w('D', 'G', 'F', 60)] },
      ],
    },
    {
      block: 'Block 03',
      note: 'No visit in the week of 1 February because of rain.',
      rows: [
        { variety: 'Variety Y', weeks: [w('A', 'B', 'A'), w('A', 'C', 'B'), null, w('C', 'F', 'E', 30), w('E', 'G', 'F', 75), w('F', 'H', 'G', 20)] },
      ],
    },
  ],
};

const round = (splits: number[]) => ['2027-06-16', '2027-06-23', '2027-06-30'].map((date, i) => ({ date, splitPct: splits[i] }));

export const demoHullSplit: HullSplit[] = [
  { block: 'Block 01', rounds: round([0, 0, 2]) },
  { block: 'Block 02', rounds: round([0, 0, 0]) },
  { block: 'Block 03', rounds: round([0, 0, 0]) },
];

// Water report: flow meter data, four finished weeks per system and the season so far.
const weeks = ['2027-05-31', '2027-06-07', '2027-06-14', '2027-06-21'];
const plan = [290, 305, 315, 320];
const system = (n: number, applied: number[], seasonApplied: number, nitrogenApplied: number): WaterSystem => ({
  id: `S${n}`,
  name: `System ${n}`,
  weeks: weeks.map((weekStart, i) => ({ weekStart, plan: plan[i], applied: applied[i] })),
  seasonPlan: 2140,
  seasonApplied,
  nitrogen: { plan: 160, applied: nitrogenApplied },
});

export const demoWater = {
  dataUntil: '2027-06-27',
  systems: [
    system(1, [284, 299, 308, 316], 2105, 157),
    system(2, [281, 262, 240, 249], 1855, 131),
    system(3, [296, 312, 333, 371], 2230, 164),
  ],
};

// Two invented spray sheets. In real use the agronomist writes them; codes, products and doses here mean nothing.
export const demoRecipes: Recipe[] = [
  { code: 'T-07', operation: 'Leaf feed', place: 'Block 03', date: '2027-06-29', hectares: 20, litresPerHa: 800, doses: [{ productId: 'pb', per1000: 3 }] },
  {
    code: 'T-08', operation: 'Spray at the start of hull split', place: 'Block 01', date: '2027-06-30', hectares: 30, litresPerHa: 1000,
    doses: [{ productId: 'pc', per1000: 0.5 }, { productId: 'pa', per1000: 2 }, { productId: 'pb', per1000: 3 }],
  },
];
