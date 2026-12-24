import { seedState } from './data';
import type { Action, State } from './types';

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
    case 'upload/add':
      return { ...state, uploads: [action.upload, ...state.uploads] };
    case 'alert/add':
      return { ...state, alerts: [action.alert, ...state.alerts] };
    case 'alert/ack':
      return { ...state, alerts: state.alerts.map(a => (a.id === action.id ? { ...a, acknowledged: true } : a)) };
    case 'goal/add':
      return { ...state, goals: [...state.goals, action.goal] };
    case 'goal/toggle':
      return { ...state, goals: state.goals.map(g => (g.id === action.id ? { ...g, done: !g.done } : g)) };
    case 'block/add':
      return { ...state, blocks: [...state.blocks, action.block] };
    case 'voice/add':
      return { ...state, voiceNotes: [action.note, ...state.voiceNotes] };
    case 'proposal/approve':
      return {
        ...state,
        tasks: action.task ? [...state.tasks, action.task] : state.tasks,
        goals: action.goal ? [...state.goals, action.goal] : state.goals,
        voiceNotes: setProposalStatus(state, action.noteId, action.proposalId, 'approved'),
      };
    case 'report/send':
      return { ...state, weeklyReports: [action.report, ...state.weeklyReports] };
    case 'suggestion/add':
      return { ...state, suggestions: [action.suggestion, ...state.suggestions] };
    case 'inbox/add':
      return { ...state, inbox: [action.message, ...state.inbox] };
    case 'inbox/read':
      return { ...state, inbox: state.inbox.map(m => (m.id === action.id ? { ...m, read: true } : m)) };
    case 'evening/add':
      return { ...state, eveningUpdates: [action.update, ...state.eveningUpdates] };
    case 'proposal/reject':
      return { ...state, voiceNotes: setProposalStatus(state, action.noteId, action.proposalId, 'rejected') };
  }
}

function setProposalStatus(state: State, noteId: string, proposalId: string, status: 'approved' | 'rejected') {
  return state.voiceNotes.map(n =>
    n.id !== noteId ? n : { ...n, proposals: n.proposals.map(p => (p.id === proposalId ? { ...p, status } : p)) },
  );
}
