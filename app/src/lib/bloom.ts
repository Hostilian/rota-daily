// What the weekly bloom table can say on its own: when a stage was reached, and which weeks varieties flowered together.
export const phenologyStages = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] as const;
export type BloomStage = (typeof phenologyStages)[number];
export type BloomWeek = { behind: BloomStage; advanced: BloomStage; dominant: BloomStage; flowerPct: number | null };
export type BloomRow = { variety: string; weeks: (BloomWeek | null)[] }; // null: no visit that week
export type BloomBlock = { block: string; note: string; rows: BloomRow[] };

// Hull split, by the weekly round. The first split hulls are the moment to talk about treatment, and all split means harvest can start
// (Assessing Phenology of Almonds, SARDI and University of California, 2018).
export type HullSplit = { block: string; rounds: { date: string; splitPct: number }[] };
export type SplitMoment = 'started' | 'finished';

// Set only in the round when the moment arrived, so it is said once.
export function splitMoment({ rounds }: HullSplit): SplitMoment | null {
  const [before, now] = rounds.slice(-2).map(r => r.splitPct);
  if (before < 100 && now >= 100) return 'finished';
  if (before < 1 && now >= 1) return 'started';
  return null;
}

export const SPLIT_MOMENT_TEXT: Record<SplitMoment, string> = {
  started: 'Hull split has started. Check with the agronomist that the treatment is planned',
  finished: 'All hulls have split. Harvest can start',
};

// A demo rule: this share of open flowers counts as "in flower".
export const IN_FLOWER_PCT = 20;

// The first visit at which most trees of any variety in the block were at the stage or past it.
export function firstReached(block: BloomBlock, stage: BloomStage, weekStarts: string[]): string | null {
  const i = weekStarts.findIndex((_, week) => block.rows.some(r => r.weeks[week] && r.weeks[week].dominant >= stage));
  return i === -1 ? null : weekStarts[i];
}

// Weeks when every variety in the block had enough open flowers to cross-pollinate.
export function weeksInFlowerTogether(block: BloomBlock, weekStarts: string[]): string[] {
  return weekStarts.filter((_, week) => block.rows.every(r => (r.weeks[week]?.flowerPct ?? 0) >= IN_FLOWER_PCT));
}
