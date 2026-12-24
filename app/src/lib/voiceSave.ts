// Saves the checked lines: each one changes its own list, and together they are one report card for the coordinator.
import type { Action, ReportLine, State } from '../types';
import { fillUp } from './machines.ts';
import { logLine } from './log.ts';
import { gapKey, lastWeek, type WaterSystem } from './water.ts';
import { taskDone, type Fact, type SpokenLine } from './voice.ts';

export type When = { today: string; now: string; newId: () => string };

function factAction(fact: Fact, state: State, systems: WaterSystem[], { today, newId }: When): Action {
  switch (fact.type) {
    case 'fill': {
      const machine = state.machines.find(m => m.id === fact.machineId)!;
      return { type: 'machine/fill', fill: { id: newId(), machineId: machine.id, litres: fact.litres, hours: fact.hours, date: today, perHour: fillUp(machine, fact.litres, fact.hours) } };
    }
    case 'delivery':
      return { type: 'stock/delivery', id: fact.productId, amount: fact.amount };
    case 'water': {
      const system = systems.find(s => s.id === fact.systemId)!;
      return { type: 'gap/answer', key: gapKey(system, lastWeek(system)), answer: { reason: fact.reason, makeUp: fact.makeUp, authorId: state.me, date: today } };
    }
    case 'work':
      return { type: 'work/progress', id: fact.workId, pct: fact.pct, date: today };
    case 'sample':
      return { type: 'sample/next', id: fact.sampleId, date: today };
  }
}

// The change a line makes, or null when it is only words for the report. A worker's job for somebody else is a request: the coordinator hands it out.
export function lineAction(line: SpokenLine, state: State, systems: WaterSystem[], when: When): Action | null {
  const { today, now, newId } = when;
  if (line.fact) return factAction(line.fact, state, systems, when);
  const task = (done: boolean): Action => ({ type: 'task/add', task: { id: newId(), text: line.text, ownerId: line.personId!, blockId: line.blockId, date: done ? today : line.due, done, photoIds: [] } });
  switch (line.kind) {
    case 'task':
      return isRequest(line, state) ? null : task(false);
    case 'done': {
      const listed = taskDone(state, line);
      return listed ? { type: 'task/toggle', id: listed.id } : task(true);
    }
    case 'repair': {
      const place = state.machines.find(m => m.id === line.machineId)?.name ?? state.blocks.find(b => b.id === line.blockId)?.name ?? 'Whole farm';
      return { type: 'repair/add', repair: { id: newId(), text: line.text, place, reportedOn: today, stage: 0 } };
    }
    case 'urgent':
      return { type: 'alert/add', alert: { id: newId(), level: 'urgent', text: line.text, authorId: state.me, createdAt: now, acknowledged: false } };
    case 'goal':
      return { type: 'goal/add', goal: { id: newId(), text: line.text, ownerId: line.personId ?? state.me, due: line.due, done: false, source: 'voice' } };
    default:
      return null;
  }
}

export const isRequest = (line: SpokenLine, state: State): boolean =>
  line.kind === 'task' && line.personId !== state.me && state.people.find(p => p.id === state.me)!.role === 'worker';

export function saveActions(lines: SpokenLine[], state: State, systems: WaterSystem[], when: When): Action[] {
  const pairs = lines.map(line => ({ line, action: lineAction(line, state, systems, when) }));
  const report = pairs.map(({ line, action }): ReportLine => ({
    id: line.id,
    kind: isRequest(line, state) ? 'request' : line.kind,
    blockId: line.blockId,
    personId: line.personId,
    line: line.fact ? logLine(state, action!)! : { key: line.text },
  }));
  return [
    ...pairs.flatMap(p => (p.action ? [p.action] : [])),
    { type: 'inbox/add', message: { id: when.newId(), authorId: state.me, lines: report, createdAt: when.now, read: false } },
  ];
}
