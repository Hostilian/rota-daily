// Pure functions: satellite change flags and the Friday report text.
// A change flag says WHERE the cover moved, never WHY.
import type { Block, State } from '../types';

export const CHANGE_THRESHOLD = 3; // percentage points between the last two snapshots

export const currentCover = (block: Block): number | null => block.cover.at(-1) ?? null;

export function coverChange(block: Block): number | null {
  const n = block.cover.length;
  return n < 2 ? null : block.cover[n - 1] - block.cover[n - 2];
}

export const isChanging = (block: Block): boolean => {
  const change = coverChange(block);
  return change !== null && Math.abs(change) >= CHANGE_THRESHOLD;
};

export function coverColour(pct: number | null): string {
  if (pct === null) return '#9e9e9e';
  if (pct >= 60) return '#2e7d32';
  if (pct >= 50) return '#9ccc65';
  return '#f9a825';
}

export function buildFridayReport(state: State, from: string, to: string): string {
  const inWeek = (day: string) => day >= from && day <= to;
  const tasks = state.tasks.filter(t => inWeek(t.date));
  const uploads = state.uploads.filter(u => inWeek(u.createdAt.slice(0, 10)));
  const urgent = state.alerts.filter(a => a.level === 'urgent' && inWeek(a.createdAt.slice(0, 10)));
  const blockName = (id: string | null) => state.blocks.find(b => b.id === id)?.name ?? 'Whole farm';

  const lines = [
    `Friday report (DEMO, fake data) · week ${from} to ${to}`,
    '',
    'Blocks',
    ...state.blocks.map(b => {
      const cover = currentCover(b);
      const change = coverChange(b);
      const flag = isChanging(b) ? ' (changing)' : '';
      return `- ${b.name}: cover ${cover ?? 'no snapshot'}%, change ${change ?? 'n/a'} pts${flag}, stage ${b.stage} (demo)`;
    }),
    '',
    'Tasks by person',
    ...state.people
      .filter(p => p.role !== 'owner')
      .map(p => {
        const mine = tasks.filter(t => t.ownerId === p.id);
        return `- ${p.name}: ${mine.filter(t => t.done).length} of ${mine.length} done`;
      }),
    '',
    `Photos and notes uploaded: ${uploads.length}`,
    ...uploads.map(u => `- ${blockName(u.blockId)}: ${u.caption || '(no caption)'}`),
    '',
    `Urgent alerts: ${urgent.length}`,
    ...urgent.map(a => `- ${a.text} (${a.acknowledged ? 'acknowledged' : 'open'})`),
  ];
  return lines.join('\n');
}
