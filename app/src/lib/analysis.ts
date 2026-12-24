// Pure functions: satellite change flags and the Friday report text.
// A change flag says WHERE the cover moved, never WHY.
import type { Block, State } from '../types';
import { gapPct, lastWeek, type WaterSystem } from './water.ts';

// Satellite cover is an estimate: a move of a few points is noise, so only a large one is worth a walk.
export const CHANGE_THRESHOLD = 20;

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

export type Translate = (english: string, vars?: Record<string, string | number>) => string;

export function buildFridayReport(state: State, water: WaterSystem[], from: string, to: string, t: Translate): string {
  const inWeek = (day: string) => day >= from && day <= to;
  const tasks = state.tasks.filter(task => inWeek(task.date));
  const uploads = state.uploads.filter(u => inWeek(u.createdAt.slice(0, 10)));
  const urgent = state.alerts.filter(a => a.level === 'urgent' && inWeek(a.createdAt.slice(0, 10)));
  const evenings = state.eveningUpdates.filter(e => inWeek(e.date));
  const blockName = (id: string | null) => (id ? t(state.blocks.find(b => b.id === id)!.name) : t('Whole farm'));
  const noSnapshot = t('no snapshot');

  const lines = [
    t('Friday report (DEMO, fake data) · week {from} to {to}', { from, to }),
    '',
    t('Blocks'),
    ...state.blocks.map(b => {
      const cover = currentCover(b);
      const change = coverChange(b);
      const flag = isChanging(b) ? t(' (changing)') : '';
      return t('- {name}: cover {cover}, change {change} pts{flag}', {
        name: t(b.name),
        cover: cover === null ? noSnapshot : `${cover}%`,
        change: change ?? t('n/a'),
        flag,
      });
    }),
    '',
    t('Water last week'),
    ...water.map(s => {
      const { plan, applied } = lastWeek(s);
      const gap = gapPct(lastWeek(s));
      return t('- {name}: {applied} of {plan} m³/ha ({gap}%)', { name: t(s.name), applied, plan, gap: gap > 0 ? `+${gap}` : gap });
    }),
    '',
    t('Tasks by person'),
    ...state.people
      .filter(p => p.role !== 'owner')
      .map(p => {
        const mine = tasks.filter(task => task.ownerId === p.id);
        return t('- {name}: {done} of {total} done', { name: t(p.name), done: mine.filter(task => task.done).length, total: mine.length });
      }),
    '',
    t('Photos and notes uploaded: {count}', { count: uploads.length }),
    ...uploads.map(u => t('- {block}: {caption}', { block: blockName(u.blockId), caption: u.caption || t('(no caption)') })),
    '',
    t('Evening updates from the coordinator'),
    ...(evenings.length ? evenings.map(e => `- ${e.date}: ${t(e.text)}`) : [t('None this week.')]),
    '',
    t('Urgent alerts: {count}', { count: urgent.length }),
    ...urgent.map(a => t('- {text} ({status})', { text: t(a.text), status: a.acknowledged ? t('acknowledged') : t('open') })),
  ];
  return lines.join('\n');
}
