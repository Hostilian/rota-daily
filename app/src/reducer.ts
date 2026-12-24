import { seedState } from './data.ts';
import type { Action, State } from './types.ts';

export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'demo/reset':
      return seedState();
    case 'me/set':
      return { ...state, me: action.id };
    case 'task/add':
      return { ...state, tasks: [...state.tasks, action.task] };
    case 'task/toggle':
      return { ...state, tasks: state.tasks.map(t => (t.id === action.id ? { ...t, done: !t.done } : t)) };
    case 'task/photo':
      return { ...state, tasks: state.tasks.map(t => (t.id === action.id ? { ...t, photoIds: [...t.photoIds, action.photoId] } : t)) };
    case 'alert/add':
      return { ...state, alerts: [action.alert, ...state.alerts] };
    case 'alert/ack':
      return { ...state, alerts: state.alerts.map(a => (a.id === action.id ? { ...a, acknowledged: true } : a)) };
    case 'goal/add':
      return { ...state, goals: [...state.goals, action.goal] };
    case 'goal/toggle':
      return { ...state, goals: state.goals.map(g => (g.id === action.id ? { ...g, done: !g.done } : g)) };
    case 'voice/add':
      return { ...state, voiceNotes: [action.note, ...state.voiceNotes] };
    case 'proposal/approve':
      return {
        ...state,
        tasks: action.task ? [...state.tasks, action.task] : state.tasks,
        goals: action.goal ? [...state.goals, action.goal] : state.goals,
        voiceNotes: setProposalStatus(state, action.noteId, action.proposalId, 'approved'),
      };
    case 'work/add':
      return { ...state, works: [...state.works, action.work] };
    case 'work/progress':
      return { ...state, works: state.works.map(w => (w.id === action.id ? { ...w, pct: action.pct, movedOn: action.date } : w)) };
    case 'work/waiting':
      return { ...state, works: state.works.map(w => (w.id === action.id ? { ...w, waitingFor: action.waitingFor, ownerDecides: false, movedOn: action.date } : w)) };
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
    case 'proposal/reject':
      return { ...state, voiceNotes: setProposalStatus(state, action.noteId, action.proposalId, 'rejected') };
  }
}

function setProposalStatus(state: State, noteId: string, proposalId: string, status: 'approved' | 'rejected') {
  return state.voiceNotes.map(n =>
    n.id !== noteId ? n : { ...n, proposals: n.proposals.map(p => (p.id === proposalId ? { ...p, status } : p)) },
  );
}
