import type { Fact, TextKind } from './voice';

// The name of each kind of line, and the list it ends up on.
export const KIND_LABEL: Record<TextKind | 'request' | Fact['type'], { label: string; where: string; to: string }> = {
  task: { label: 'Task', where: 'Today’s tasks', to: '/today' },
  done: { label: 'Finished', where: 'Ticked off, and in the weekly report', to: '/work' },
  repair: { label: 'Repair', where: 'Machines and repairs', to: '/machines' },
  request: { label: 'Request', where: 'Reports from the team', to: '/today' },
  need: { label: 'Something needed', where: 'Weekly report, items needed', to: '/reports' },
  urgent: { label: 'Urgent', where: 'A pop-up for the coordinator', to: '/today' },
  goal: { label: 'Goal', where: 'Monday goals', to: '/reports' },
  note: { label: 'Note', where: 'Weekly report, notes from the team', to: '/reports' },
  fill: { label: 'Fuel', where: 'Machines and repairs', to: '/machines' },
  delivery: { label: 'Delivery', where: 'Spray sheet and store', to: '/spray' },
  water: { label: 'Water', where: 'Water and fertilizer', to: '/water' },
  work: { label: 'Long job', where: 'Long jobs', to: '/work' },
  sample: { label: 'Sample', where: 'Soil and leaf samples', to: '/samples' },
};
