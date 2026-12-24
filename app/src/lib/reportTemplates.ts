// Structure follows the reports the farm team already sends: weekly report, water report and phenology report.
// Every value here is invented. No real names, farms or measurements belong in this public repo.
import type { SilentProbe } from './checkFirst';
import type { WaterSystem } from './water';

export const weeklyReportSections = [
  { title: 'Week and dates', detail: 'Week number and the Monday to Sunday dates' },
  { title: 'Planned for next week', detail: 'Operations to do next week, by block' },
  { title: 'Started (% done)', detail: 'Short, medium and long term work, each with a percentage' },
  { title: 'Completed', detail: 'Work finished this week' },
  { title: 'Items needed', detail: 'Materials or help needed to finish next week\u2019s tasks' },
  { title: 'Main concerns', detail: 'What the coordinator must know' },
  { title: 'Absences and events', detail: 'Leave, training and team events' },
] as const;

export const demoWeeklyReport = {
  week: 'Week 26',
  dates: '28/06 to 04/07',
  planned: ['Block 01: mow between the rows', 'Block 03: check drip lines'],
  started: [
    { term: 'Short term', task: 'Irrigation check', pct: 40 },
    { term: 'Medium term', task: 'Fence repair', pct: 15 },
  ],
  completed: ['Pump pressure check'],
  needed: ['Spare filter for System 2'],
  concerns: ['Soil probe silent for 6 hours at Block 03'],
  absences: ['Worker B on leave, 7 to 9 July'],
};

export const demoProbes: SilentProbe[] = [{ blockId: 'B-03', hours: 6 }];

// Bloom stages use the team's scale A to H. The meaning of each letter is not stated here.
export const phenologyStages = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] as const;
export type BloomStage = (typeof phenologyStages)[number];
export type BloomWeek = { behind: BloomStage; advanced: BloomStage; dominant: BloomStage; flowerPct: number | null };
export type BloomRow = { variety: string; weeks: (BloomWeek | null)[] }; // null: no visit that week

const w = (behind: BloomStage, advanced: BloomStage, dominant: BloomStage, flowerPct: number | null = null): BloomWeek => ({ behind, advanced, dominant, flowerPct });

export const demoBloom: { weekStarts: string[]; blocks: { block: string; note: string; rows: BloomRow[] }[] } = {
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

// Water report: flow meter data, four finished weeks per system and the season so far.
const weeks = ['2027-05-31', '2027-06-07', '2027-06-14', '2027-06-21'];
const plan = [290, 305, 315, 320];
const system = (n: number, applied: number[], seasonApplied: number, note: string): WaterSystem => ({
  id: `S${n}`,
  name: `System ${n}`,
  weeks: weeks.map((weekStart, i) => ({ weekStart, plan: plan[i], applied: applied[i] })),
  seasonPlan: 2140,
  seasonApplied,
  note,
});

export const demoWater = {
  dataUntil: '2027-06-27',
  systems: [
    system(1, [284, 299, 308, 316], 2105, 'On plan all month.'),
    system(2, [281, 262, 240, 249], 1855, 'One pump ran for part of the week during a repair. Is the repair finished?'),
    system(3, [296, 312, 333, 371], 2230, 'The timer was changed on Tuesday. Nobody has confirmed the new setting.'),
  ],
};
