// The short list of places to look at first today. It says WHERE a reading moved and by how much, never WHY.
import type { State } from '../types';
import { coverChange, isChanging } from './analysis.ts';
import { isLowBattery, isSilent, type Device } from './devices.ts';
import { SPLIT_MOMENT_TEXT, splitMoment, type HullSplit } from './bloom.ts';
import { isServiceLate, isUnbooked, hoursLeft } from './machines.ts';
import { isUndecided, isUnsent } from './samples.ts';
import { shortages, type Recipe } from './spray.ts';
import { gapPct, isUnexplained, lastWeek, type WaterSystem } from './water.ts';
import { daysBetween } from './works.ts';

export type CheckItem = {
  id: string;
  kind: 'device' | 'stock' | 'repair' | 'stage' | 'water' | 'sample' | 'satellite';
  place: string;
  reason: string; // English key for t()
  vars: Record<string, string | number>;
  link: string;
  systemId?: string; // water only: someone can be asked why
};

const bySize = (a: { size: number }, b: { size: number }) => Math.abs(b.size) - Math.abs(a.size);

// Order: devices that stopped or are about to, then a missing product and faults nobody booked, then water nobody has explained, then bags nobody sent and lab results nobody decided on, then late services, stages of the crop that just arrived, and cover. Largest first.
export function checkFirst(state: State, systems: WaterSystem[], devices: Device[], splits: HullSplit[], recipes: Recipe[], today: string): CheckItem[] {
  const { blocks, gapAnswers: answers } = state;
  const silent = devices.filter(isSilent).map((d): CheckItem => ({
    id: `silent-${d.id}`, kind: 'device', place: d.place, reason: '{device} silent for {hours} hours', vars: { device: d.name, hours: d.silentHours }, link: '/water',
  }));
  const battery = devices.filter(d => !isSilent(d) && isLowBattery(d)).map((d): CheckItem => ({
    id: `battery-${d.id}`, kind: 'device', place: d.place, reason: '{device} battery at {pct}%', vars: { device: d.name, pct: d.batteryPct }, link: '/water',
  }));
  const stock = shortages(recipes, state.products, state.sprayUses).map((s): CheckItem => ({
    id: `stock-${s.recipe.code}-${s.product.id}`, kind: 'stock', place: s.recipe.place, reason: 'Spray {code}: {missing} {unit} of {product} missing',
    vars: { code: s.recipe.code, missing: s.missing, unit: s.product.unit, product: s.product.name }, link: '/spray',
  }));
  const faults = state.repairs.filter(r => isUnbooked(r, today)).map((r): CheckItem => ({
    id: `repair-${r.id}`, kind: 'repair', place: r.place, reason: '{what}. Reported {days} days ago, no company booked', vars: { what: r.text, days: daysBetween(r.reportedOn, today) }, link: '/machines',
  }));
  const services = state.machines.filter(isServiceLate).map((m): CheckItem => ({
    id: `service-${m.id}`, kind: 'repair', place: m.name, reason: 'Service is {hours} hours late', vars: { hours: -hoursLeft(m) }, link: '/machines',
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
  const samples = state.samples.flatMap((s): CheckItem[] => {
    const item = { id: `sample-${s.id}`, kind: 'sample' as const, place: s.place, link: '/samples' };
    if (isUnsent(s, today)) return [{ ...item, reason: '{kind}: bags waiting {days} days to go to the lab', vars: { kind: s.kind, days: daysBetween(s.movedOn, today) } }];
    return isUndecided(s) ? [{ ...item, reason: '{kind}: lab results are in, waiting for the agronomist', vars: { kind: s.kind } }] : [];
  });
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
  return [...silent, ...battery, ...stock, ...faults, ...water, ...samples, ...services, ...stages, ...cover];
}
