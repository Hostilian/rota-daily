// The short list of places to look at first today. It says WHERE a reading moved and by how much, never WHY.
import type { Block } from '../types';
import { coverChange, isChanging } from './analysis.ts';
import { isLowBattery, isSilent, type Device } from './devices.ts';
import { SPLIT_MOMENT_TEXT, splitMoment, type HullSplit } from './bloom.ts';
import { gapPct, isUnexplained, lastWeek, type GapAnswers, type WaterSystem } from './water.ts';

export type CheckItem = {
  id: string;
  kind: 'device' | 'stage' | 'water' | 'satellite';
  place: string;
  reason: string; // English key for t()
  vars: Record<string, string | number>;
  link: string;
  systemId?: string; // water only: someone can be asked why
};

const bySize = (a: { size: number }, b: { size: number }) => Math.abs(b.size) - Math.abs(a.size);

// Order: devices that stopped or are about to, then stages of the crop that just arrived, then water nobody has explained, then cover. Largest first.
export function checkFirst(blocks: Block[], systems: WaterSystem[], devices: Device[], answers: GapAnswers, splits: HullSplit[]): CheckItem[] {
  const silent = devices.filter(isSilent).map((d): CheckItem => ({
    id: `silent-${d.id}`, kind: 'device', place: d.place, reason: '{device} silent for {hours} hours', vars: { device: d.name, hours: d.silentHours }, link: '/water',
  }));
  const battery = devices.filter(d => !isSilent(d) && isLowBattery(d)).map((d): CheckItem => ({
    id: `battery-${d.id}`, kind: 'device', place: d.place, reason: '{device} battery at {pct}%', vars: { device: d.name, pct: d.batteryPct }, link: '/water',
  }));
  const stages = splits.flatMap((h): CheckItem[] => {
    const moment = splitMoment(h);
    return moment ? [{ id: `split-${h.block.replace(' ', '-')}`, kind: 'stage', place: h.block, reason: SPLIT_MOMENT_TEXT[moment], vars: {}, link: '/phenology' }] : [];
  });
  const water = systems
    .filter(s => isUnexplained(s, answers))
    .map(s => ({ s, size: gapPct(lastWeek(s)) }))
    .sort(bySize)
    .map(({ s, size }): CheckItem => ({
      id: `water-${s.id}`,
      kind: 'water',
      place: s.name,
      reason: size < 0 ? '{pct}% less water than planned last week' : '{pct}% more water than planned last week',
      vars: { pct: Math.abs(size) },
      link: '/water',
      systemId: s.id,
    }));
  const cover = blocks
    .filter(isChanging)
    .map(b => ({ b, size: coverChange(b)! }))
    .sort(bySize)
    .map(({ b, size }): CheckItem => ({
      id: `cover-${b.id}`,
      kind: 'satellite',
      place: b.name,
      reason: size < 0 ? 'Green cover down {pts} points since the last image' : 'Green cover up {pts} points since the last image',
      vars: { pts: Math.abs(size) },
      link: '/blocks',
    }));
  return [...silent, ...battery, ...stages, ...water, ...cover];
}
