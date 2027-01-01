// The owner's "today so far" list. Every tap that changes the farm's day writes one line, so nobody reports it twice.
import { reducer } from '../reducer.ts';
import type { Action, State, Task } from '../types.ts';
import { demoNow } from './dates.ts';
import { demoWater } from './reportTemplates.ts';
import { REPAIR_STAGES } from './machines.ts';
import { SAMPLE_STAGES } from './samples.ts';
import { taskLine, type Line } from './weeklyReport.ts';

export function logLine(state: State, action: Action): Line | null {
  const person = (id: string) => state.people.find(p => p.id === id)!.name;
  const work = (id: string) => state.works.find(w => w.id === id)!.text;
  switch (action.type) {
    case 'task/add':
      if (action.task.done) return doneLine(state, action.task);
      return { key: 'New task for {name}: {task}', vars: { name: person(action.task.ownerId), task: taskLine(action.task) } };
    case 'task/toggle': {
      const task = state.tasks.find(x => x.id === action.id);
      if (!task) return null;
      const willBe = action.done ?? !task.done;
      if (!willBe || task.done) return null; // an undone tick is a correction, not an event; a repeat tick is nothing
      return doneLine(state, task);
    }
    case 'task/drop': {
      const task = state.tasks.find(x => x.id === action.id)!;
      return { key: '{name} dropped a task: {task}. Reason: {reason}', vars: { name: person(action.by), task: taskLine(task), reason: action.reason.trim() } };
    }
    case 'alert/add':
      return { key: 'Urgent: {text}', vars: { text: action.alert.text } };
    case 'alert/ack':
      return action.task ? logLine(state, { type: 'task/add', task: action.task }) : { key: 'Urgent alert seen: {text}', vars: { text: state.alerts.find(a => a.id === action.id)!.text } };
    case 'inbox/add': {
      // The other lines of a report change a list, and that change already wrote its own line.
      const words = action.message.lines.filter(l => l.kind === 'note' || l.kind === 'need').map(l => l.line.key);
      return words.length ? { key: 'Message: {text}', vars: { text: words.join('. ') } } : null;
    }
    case 'goal/add':
      return { key: 'New goal: {text}', vars: { text: action.goal.text } };
    case 'gap/ask':
      return { key: 'Asked {name} why {place} was off its water plan', vars: { name: person(action.personId), place: placeOf(action.key) } };
    case 'gap/answer':
      return { key: 'Water at {place}: {reason}', vars: { place: placeOf(action.key), reason: action.answer.reason } };
    case 'work/progress':
      return { key: '{work}: {pct}% done', vars: { work: work(action.id), pct: action.pct } };
    case 'work/goOn':
      return { key: '{work} can go on', vars: { work: work(action.id) } };
    case 'work/decide':
      return action.message.lines[0].line;
    case 'report/send':
      return { key: 'Weekly report sent' };
    case 'evening/add':
      return { key: 'Evening update: {text}', vars: { text: action.update.text } };
    case 'stock/delivery': {
      const p = state.products.find(x => x.id === action.id)!;
      return { key: 'Delivered: {amount} {unit} of {product}', vars: { amount: action.amount, unit: p.unit, product: p.name } };
    }
    case 'spray/finish':
      return { key: 'Spray {code} finished', vars: { code: action.use.code } };
    case 'machine/fill':
      return { key: '{machine}: {litres} L at {hours} hours', vars: { machine: machine(state, action.fill.machineId), litres: action.fill.litres, hours: action.fill.hours } };
    case 'machine/serviced':
      return { key: '{machine}: service done', vars: { machine: machine(state, action.id) } };
    case 'repair/add':
      return { key: '{place}: {what}. {stage}', vars: { place: action.repair.place, what: action.repair.text, stage: REPAIR_STAGES[0] } };
    case 'repair/next': {
      const r = state.repairs.find(x => x.id === action.id)!;
      return { key: '{place}: {what}. {stage}', vars: { place: r.place, what: r.text, stage: REPAIR_STAGES[r.stage + 1] } };
    }
    case 'sample/next': {
      const s = state.samples.find(x => x.id === action.id)!;
      return { key: '{place}, {kind}: {stage}', vars: { place: s.place, kind: s.kind, stage: SAMPLE_STAGES[s.stage + 1] } };
    }
    case 'sample/decide':
      return { key: 'Decided after the lab results of {place}: {decision}', vars: { place: state.samples.find(s => s.id === action.id)!.place, decision: action.decision } };
    default:
      return null;
  }
}

const doneLine = (state: State, task: Task): Line =>
  task.blockId
    ? { key: 'Done: {task}, {place}', vars: { task: taskLine(task), place: state.blocks.find(b => b.id === task.blockId)!.name } }
    : { key: 'Done: {task}', vars: { task: taskLine(task) } };
const machine = (state: State, id: string): string => state.machines.find(m => m.id === id)!.name;
const placeOf = (key: string): string => demoWater.systems.find(s => key.startsWith(`${s.id}|`))!.name;

export function withLog(state: State, action: Action): State {
  const next = reducer(state, action);
  const line = logLine(state, action);
  return line ? { ...next, log: [{ at: demoNow().toISOString(), who: state.me, line }, ...next.log] } : next;
}
