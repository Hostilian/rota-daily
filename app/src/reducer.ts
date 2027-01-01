import { seedState } from './data.ts';
import type { Action, State } from './types.ts';

export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'demo/reset':
      return seedState();
    case 'me/set':
      return { ...state, me: action.id };
    case 'team/fresh':
      return {
        ...state, tasks: [], alerts: [], goals: [], weeklyReports: [], inbox: [], eveningUpdates: [], works: [], log: [],
        absences: [], repairs: [], gapAnswers: {}, gapAsked: {},
      };
    case 'person/rename': {
      const name = action.name.trim().slice(0, 60);
      if (!name) return state;
      return { ...state, people: state.people.map(p => (p.id === action.id ? { ...p, name } : p)) };
    }
    case 'person/add':
      if (state.people.some(p => p.id === action.person.id) || !action.person.name.trim()) return state;
      return { ...state, people: [...state.people, { ...action.person, name: action.person.name.trim() }] };
    case 'task/add':
      return { ...state, tasks: [...state.tasks, action.task] };
    case 'task/toggle':
      return { ...state, tasks: state.tasks.map(t => (t.id === action.id ? { ...t, done: action.done ?? !t.done } : t)) };
    case 'task/drop':
      if (!action.reason.trim()) return state; // no reason, no drop
      return { ...state, tasks: state.tasks.map(t => (t.id === action.id ? { ...t, dropped: { reason: action.reason.trim(), date: action.date, by: action.by } } : t)) };
    case 'task/row':
      return { ...state, tasks: state.tasks.map(t => (t.id === action.id ? { ...t, rows: (t.rows ?? 0) + 1 } : t)) };
    case 'task/photo':
      return { ...state, tasks: state.tasks.map(t => (t.id === action.id ? { ...t, photoIds: [...t.photoIds, action.photoId] } : t)) };
    case 'alert/add':
      return { ...state, alerts: [action.alert, ...state.alerts] };
    case 'alert/ack':
      return { ...state, alerts: state.alerts.map(a => (a.id === action.id ? { ...a, acknowledged: true } : a)), tasks: action.task ? [...state.tasks, action.task] : state.tasks };
    case 'goal/add':
      return { ...state, goals: [...state.goals, action.goal] };
    case 'goal/toggle':
      return { ...state, goals: state.goals.map(g => (g.id === action.id ? { ...g, done: action.done ?? !g.done } : g)) };
    case 'work/add':
      return { ...state, works: [...state.works, action.work] };
    case 'work/progress':
      return { ...state, works: state.works.map(w => (w.id === action.id ? { ...w, pct: action.pct, movedOn: action.date } : w)) };
    case 'work/goOn':
      return { ...state, works: state.works.map(w => (w.id === action.id ? { ...w, waitingFor: null, movedOn: action.date } : w)) };
    case 'work/decide':
      return {
        ...state,
        works: state.works.map(w => (w.id === action.id ? { ...w, waitingFor: action.waitingFor, ownerDecides: false, movedOn: action.date } : w)),
        inbox: [action.message, ...state.inbox],
      };
    case 'gap/ask':
      return { ...state, gapAsked: { ...state.gapAsked, [action.key]: action.personId } };
    case 'gap/answer':
      return { ...state, gapAnswers: { ...state.gapAnswers, [action.key]: action.answer } };
    case 'report/send':
      return { ...state, weeklyReports: [action.report, ...state.weeklyReports] };
    case 'inbox/add':
      return { ...state, inbox: [action.message, ...state.inbox] };
    case 'inbox/read':
      return { ...state, inbox: state.inbox.map(m => (m.id === action.id ? { ...m, read: true } : m)) };
    case 'evening/add':
      return { ...state, eveningUpdates: [action.update, ...state.eveningUpdates] };
    case 'stock/delivery':
      return { ...state, products: state.products.map(p => (p.id === action.id ? { ...p, stock: p.stock + action.amount } : p)) };
    case 'spray/finish':
      return {
        ...state,
        sprayUses: [action.use, ...state.sprayUses],
        products: state.products.map(p => (p.id in action.use.used ? { ...p, stock: p.stock - action.use.used[p.id] } : p)),
      };
    case 'machine/fill':
      return {
        ...state,
        fills: [action.fill, ...state.fills],
        machines: state.machines.map(m => (m.id === action.fill.machineId ? { ...m, hours: action.fill.hours } : m)),
      };
    case 'machine/serviced':
      return { ...state, machines: state.machines.map(m => (m.id === action.id ? { ...m, nextService: m.hours + m.serviceEvery } : m)) };
    case 'repair/add':
      return { ...state, repairs: [action.repair, ...state.repairs] };
    case 'repair/next':
      return { ...state, repairs: state.repairs.map(r => (r.id === action.id ? { ...r, stage: r.stage + 1 } : r)) };
    case 'sample/next':
      return { ...state, samples: state.samples.map(s => (s.id === action.id ? { ...s, stage: s.stage + 1, movedOn: action.date } : s)) };
    case 'sample/decide':
      return {
        ...state,
        samples: state.samples.map(s => (s.id === action.id ? { ...s, decision: action.decision } : s)),
        works: action.work ? [...state.works, action.work] : state.works,
      };
  }
}
