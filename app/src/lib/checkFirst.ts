// The short list of places to look at first today. It says WHERE a reading moved and by how much, never WHY.
import type { Block } from '../types';
import { coverChange, isChanging } from './analysis.ts';
import { gapPct, isOffPlan, lastWeek, type WaterSystem } from './water.ts';

export type SilentProbe = { blockId: string; hours: number };

export type CheckItem = {
  id: string;
  kind: 'probe' | 'water' | 'satellite';
  place: string;
  reason: string; // English key for t()
  vars: Record<string, number>;
  link: string;
};

// Order: silent probes, then water by size of the gap, then cover by size of the change.
export function checkFirst(blocks: Block[], systems: WaterSystem[], probes: SilentProbe[]): CheckItem[] {
  const silent = probes.map((p): CheckItem => ({
    id: `probe-${p.blockId}`,
    kind: 'probe',
    place: blocks.find(b => b.id === p.blockId)!.name,
    reason: 'Soil probe silent for {hours} hours',
    vars: { hours: p.hours },
    link: '/map',
  }));
  const water = systems
    .filter(isOffPlan)
    .map(s => ({ s, gap: gapPct(lastWeek(s)) }))
    .sort((a, b) => Math.abs(b.gap) - Math.abs(a.gap))
    .map(({ s, gap }): CheckItem => ({
      id: `water-${s.id}`,
      kind: 'water',
      place: s.name,
      reason: gap < 0 ? '{pct}% less water than planned last week' : '{pct}% more water than planned last week',
      vars: { pct: Math.abs(gap) },
      link: '/water',
    }));
  const cover = blocks
    .filter(isChanging)
    .map(b => ({ b, change: coverChange(b)! }))
    .sort((a, b) => Math.abs(b.change) - Math.abs(a.change))
    .map(({ b, change }): CheckItem => ({
      id: `cover-${b.id}`,
      kind: 'satellite',
      place: b.name,
      reason: change < 0 ? 'Green cover down {pts} points since the last image' : 'Green cover up {pts} points since the last image',
      vars: { pts: Math.abs(change) },
      link: '/satellite',
    }));
  return [...silent, ...water, ...cover];
}
