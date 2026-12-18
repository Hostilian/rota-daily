// Structure follows the weekly reports the farm team sends each week and the weekly phenology report.
// Every value here is invented demo text. No real names, farms or measurements belong in this public repo.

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
  week: 'Week 50 (demo)',
  dates: '13/12 to 19/12 (demo)',
  planned: ['Block 01 (demo): prune rows', 'Block 03 (demo): check drip lines'],
  started: [
    { term: 'Short term', task: 'Irrigation check (demo)', pct: 40 },
    { term: 'Medium term', task: 'Fence repair (demo)', pct: 15 },
  ],
  completed: ['Pump pressure check (demo)'],
  needed: ['Spare filter (demo)'],
  concerns: ['Soil probe reading missing for 6 hours (demo)'],
  absences: ['Worker B leave, 22 to 24 Dec (demo)'],
};

// Stage letters follow the team's scale A to H. The meaning of each letter is not stated here.
export const phenologyStages = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] as const;

export type PhenologyRow = {
  system: string;
  variety: string;
  mostBehind: string;
  mostAdvanced: string;
  predominant: string;
  flowerPct: number | null;
};

export const demoPhenology: PhenologyRow[] = [
  { system: 'Block 01 (demo)', variety: 'Variety X (demo)', mostBehind: 'F', mostAdvanced: 'H', predominant: 'G', flowerPct: 80 },
  { system: 'Block 02 (demo)', variety: 'Variety Y (demo)', mostBehind: 'C', mostAdvanced: 'G', predominant: 'D', flowerPct: 50 },
  { system: 'Block 03 (demo)', variety: 'Variety Z (demo)', mostBehind: 'F', mostAdvanced: 'G', predominant: 'F', flowerPct: null },
];

// Water report structure: planned and applied m3 per hectare per system, from flow meter data.
// Every number and date here is invented.
export const demoWater = {
  reportDate: '01/01/2027 (demo)',
  dataUntil: '31/12/2026 (demo)',
  source: 'Flow meters (demo)',
  systems: [
    { system: 'System 1 (demo)', plan: 300, applied: 280 },
    { system: 'System 2 (demo)', plan: 320, applied: 335 },
    { system: 'System 3 (demo)', plan: 290, applied: 270 },
  ],
  note: 'Example note (demo): one pump ran for part of the week during a repair.',
} as const;
