// Pure functions: satellite change flags.
// A change flag says WHERE the cover moved, never WHY.
import type { Block } from '../types';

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
