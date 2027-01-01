// Who may make which change in a shared team. The server checks every entry against this, so a phone cannot act as
// someone else or take a decision that is not its person's to take; the app uses the same table to hide what a
// person cannot do. The public demo (not shared) lets anyone try every role.
import type { Action, Role } from '../types.ts';

// Decisions that spend money or settle a lab result: the owner's.
const OWNER: Action['type'][] = ['work/decide', 'sample/decide', 'team/fresh'];
// Running the farm: giving work, planning, stock, machines and reports. The owner and the coordinator.
const LEAD: Action['type'][] = [
  'goal/add', 'goal/toggle', 'work/add', 'work/goOn', 'gap/ask', 'report/send', 'stock/delivery',
  'machine/serviced', 'repair/next', 'sample/next', 'person/add',
];

export const isLead = (role: Role | undefined): boolean => role === 'owner' || role === 'coordinator';

// personId is the person the phone belongs to. A worker may add a task only for themself (a note to self, or a
// check the app suggests); giving tasks to others is for the owner and coordinator.
export function allowed(role: Role, personId: string, action: Action): boolean {
  if (OWNER.includes(action.type)) return role === 'owner';
  if (LEAD.includes(action.type)) return isLead(role);
  if (action.type === 'task/add') return isLead(role) || action.task.ownerId === personId;
  if (action.type === 'task/drop') return action.by === personId;
  if (action.type === 'person/rename') return isLead(role) || action.id === personId;
  return true;
}

// Who a person may invite: the owner anyone, the coordinator workers and other coordinators, a worker nobody.
export const mayInvite = (role: Role, invitee: Role): boolean =>
  role === 'owner' || (role === 'coordinator' && invitee !== 'owner');
