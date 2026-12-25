// Writes the weekly report from what the team already recorded, in the sections the team already uses.
// Each line keeps its English key and values, so the same report can be read in English or Portuguese.
import type { State, Task } from '../types';
import { coverChange, isChanging } from './analysis.ts';
import { isoToday } from './dates.ts';
import { isLowBattery, isSilent, type Device } from './devices.ts';
import { SPLIT_MOMENT_TEXT, splitMoment, type HullSplit } from './bloom.ts';
import { hoursLeft, isRepairOpen, isServiceLate, REPAIR_STAGES } from './machines.ts';
import { SAMPLE_STAGES } from './samples.ts';
import { isUseOff, needed, shortages, useGapPct, type Recipe } from './spray.ts';
import { gapKey, gapPct, MAKE_UP_TEXT, isOffPlan, lastWeek, type WaterSystem } from './water.ts';
import { isOpen, isStuck, STUCK_DAYS, TERMS } from './works.ts';

export type Line = { key: string; vars?: Record<string, string | number | Line> };
export type Section = { title: string; lines: Line[] };
export type Translate = (english: string, vars?: Record<string, string | number>) => string;

// Names inside a line (blocks, people, systems) are translated too.
export const lineText = (line: Line, t: Translate): string =>
  t(line.key, Object.fromEntries(Object.entries(line.vars ?? {}).map(([k, v]) => [k, typeof v === 'string' ? t(v) : typeof v === 'object' ? lineText(v, t) : v])));

export const taskLine = (task: Task): Line => ({ key: task.text, vars: task.vars });

export function reportText(heading: string, sections: Section[], t: Translate): string {
  return [heading, ...sections.flatMap(s => ['', t(s.title), ...(s.lines.length ? s.lines.map(l => `- ${lineText(l, t)}`) : [`- ${t('Nothing this week')}`])])].join('\n');
}

export function weeklySections(state: State, systems: WaterSystem[], devices: Device[], splits: HullSplit[], recipes: Recipe[], from: string, today: string): Section[] {
  const inWeek = (day: string) => day >= from && day <= today;
  const personName = (id: string) => state.people.find(p => p.id === id)!.name;
  const open = state.works.filter(isOpen);

  const water = systems.map((s): Line => {
    const { plan, applied } = lastWeek(s);
    const gap = gapPct(lastWeek(s));
    const vars = { name: s.name, applied, plan, gap: gap > 0 ? `+${gap}` : `${gap}` };
    const answer = state.gapAnswers[gapKey(s, lastWeek(s))];
    if (!isOffPlan(s)) return { key: '{name}: {applied} of {plan} m³/ha ({gap}%)', vars };
    if (!answer) return { key: '{name}: {applied} of {plan} m³/ha ({gap}%). Reason not known yet', vars };
    if (answer.makeUp === null) return { key: '{name}: {applied} of {plan} m³/ha ({gap}%). {reason}', vars: { ...vars, reason: answer.reason } };
    return { key: '{name}: {applied} of {plan} m³/ha ({gap}%). {reason}. {makeUp}', vars: { ...vars, reason: answer.reason, makeUp: MAKE_UP_TEXT[`${answer.makeUp}`] } };
  });

  const concerns: Line[] = [
    ...state.alerts.filter(a => a.level === 'urgent' && inWeek(isoToday(new Date(a.createdAt)))).map(a => ({ key: a.text })),
    ...splits.flatMap(h => {
      const moment = splitMoment(h);
      return moment ? [{ key: '{block}: {what}', vars: { block: h.block, what: SPLIT_MOMENT_TEXT[moment] } }] : [];
    }),
    ...open.filter(w => isStuck(w, today)).map(w => ({ key: '{work}: no progress for {days} days or more', vars: { work: w.text, days: STUCK_DAYS } })),
    ...devices.filter(isSilent).map(d => ({ key: '{device}, {place}: silent for {hours} hours', vars: { device: d.name, place: d.place, hours: d.silentHours } })),
    ...devices.filter(d => !isSilent(d) && isLowBattery(d)).map(d => ({ key: '{device}, {place}: battery at {pct}%', vars: { device: d.name, place: d.place, pct: d.batteryPct } })),
    ...state.blocks.filter(isChanging).map(b => ({ key: '{block}: green cover changed by {pts} points', vars: { block: b.name, pts: coverChange(b)! } })),
  ];

  const sprays = state.sprayUses.filter(u => inWeek(u.date)).flatMap((u): Line[] => {
    const recipe = recipes.find(r => r.code === u.code)!;
    const off = recipe.doses.filter(d => isUseOff(needed(recipe, d), u.used[d.productId]));
    return [
      { key: '{code}, {place}: {ha} ha done', vars: { code: u.code, place: recipe.place, ha: recipe.hectares } },
      ...off.map((d): Line => {
        const gap = useGapPct(needed(recipe, d), u.used[d.productId]);
        return { key: '{code}: {product} used {gap}% against the sheet', vars: { code: u.code, product: state.products.find(p => p.id === d.productId)!.name, gap: gap > 0 ? `+${gap}` : `${gap}` } };
      }),
    ];
  });
  const repairs: Line[] = [
    ...state.machines.filter(isServiceLate).map(m => ({ key: '{machine}: service is {hours} hours late', vars: { machine: m.name, hours: -hoursLeft(m) } })),
    ...state.repairs.filter(isRepairOpen).map(r => ({ key: '{place}: {what}. {stage}', vars: { place: r.place, what: r.text, stage: REPAIR_STAGES[r.stage] } })),
  ];

  const samples = state.samples.filter(s => s.stage > 0 && (s.decision === null || inWeek(s.movedOn))).map((s): Line => ({ key: '{place}, {kind}: {stage}', vars: { place: s.place, kind: s.kind, stage: s.decision ?? SAMPLE_STAGES[s.stage] } }));

  const said = (kind: 'need' | 'note'): Line[] => state.inbox.filter(m => inWeek(isoToday(new Date(m.createdAt)))).flatMap(m => m.lines.filter(l => l.kind === kind).map(l => l.line));

  const sections: Section[] = [
    { title: 'Water last week', lines: water },
    { title: 'Sprays', lines: sprays },
    { title: 'Machines and repairs', lines: repairs },
    ...(samples.length ? [{ title: 'Soil and leaf samples', lines: samples }] : []), // seasonal, so the heading only appears when there is something
    { title: 'Planned for next week', lines: state.goals.filter(g => !g.done).map(g => ({ key: '{goal} ({name})', vars: { goal: g.text, name: personName(g.ownerId) } })) },
    {
      title: 'Started (% done)',
      lines: TERMS.flatMap(term => open.filter(w => w.term === term)).map(w => ({ key: '{work}: {pct}% ({who})', vars: { work: w.text, pct: w.pct, who: w.who } })),
    },
    {
      title: 'Completed',
      lines: [
        ...state.works.filter(w => !isOpen(w) && inWeek(w.movedOn)).map(w => ({ key: w.text })),
        ...state.tasks.filter(task => task.done && inWeek(task.date)).map(task =>
          task.blockId ? { key: '{task}, {block}', vars: { task: taskLine(task), block: state.blocks.find(b => b.id === task.blockId)!.name } } : taskLine(task)),
        ...state.goals.filter(g => g.done).map(g => ({ key: g.text })),
      ],
    },
    {
      title: 'Items needed',
      lines: [
        ...shortages(recipes, state.products, state.sprayUses).map(s => ({ key: '{missing} {unit} of {product} for spray {code}', vars: { missing: s.missing, unit: s.product.unit, product: s.product.name, code: s.recipe.code } })),
        ...said('need'),
        ...open.filter(w => w.waitingFor).map(w => ({ key: '{work}: {waiting}', vars: { work: w.text, waiting: w.waitingFor! } })),
      ],
    },
    { title: 'Main concerns', lines: concerns },
    { title: 'Notes from the team', lines: [...said('note'), ...state.eveningUpdates.filter(e => inWeek(e.date)).flatMap(e => e.text.split('\n').filter(l => l.trim()).map(l => ({ key: l.trim() })))] },
    { title: 'Absences and events', lines: state.absences.map(key => ({ key })) },
  ];
  return sections;
}
