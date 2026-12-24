import type { Line, Section } from './lib/weeklyReport';
import type { GapAnswer, GapAnswers } from './lib/water';
import type { Work } from './lib/works';
import type { Product, SprayUse } from './lib/spray';
import type { Sample } from './lib/samples';
import type { Fill, Machine, Repair } from './lib/machines';

// Shapes for the demo state. Every value stored here is fake demo data.
export type Role = 'owner' | 'coordinator' | 'worker';
export type Person = { id: string; name: string; role: Role };
export type LatLng = [number, number];

export type Block = {
  id: string;
  name: string;
  hectares: number;
  cover: number[]; // green cover %, aligned with State.snapshotDates
  polygon: LatLng[];
};

export type Task = {
  id: string;
  text: string;
  ownerId: string;
  blockId: string | null;
  date: string; // YYYY-MM-DD
  done: boolean;
  photoIds: string[];
};

export type Alert = {
  id: string;
  level: 'urgent' | 'info';
  text: string;
  authorId: string;
  createdAt: string; // ISO
  acknowledged: boolean;
};

export type Goal = {
  id: string;
  text: string;
  ownerId: string;
  due: string; // YYYY-MM-DD
  done: boolean;
  source: 'manual' | 'voice' | 'evening';
};

export type Proposal = {
  id: string;
  kind: 'goal' | 'task';
  text: string;
  ownerId: string | null;
  blockId: string | null;
  due: string;
  status: 'pending' | 'approved' | 'rejected';
};

export type VoiceNote = {
  id: string;
  createdAt: string; // ISO
  transcript: string;
  proposals: Proposal[];
};

// A short message from a worker (usually a voice note) to the coordinator.
export type InboxMessage = { id: string; authorId: string; text: string; createdAt: string; read: boolean };

// The coordinator's end-of-day update. Its lines feed the Friday report and the Monday goals.
export type EveningUpdate = { id: string; authorId: string; date: string; text: string };

// What was done today, by whom and when. Written by the app from what people tap, newest first.
export type LogEntry = { at: string; who: string; line: Line };

export type State = {
  me: string;
  people: Person[];
  blocks: Block[];
  snapshotDates: string[];
  newestCloudFree: string;
  tasks: Task[];
  alerts: Alert[];
  goals: Goal[];
  voiceNotes: VoiceNote[];
  weeklyReports: WeeklyReport[];
  inbox: InboxMessage[];
  eveningUpdates: EveningUpdate[];
  works: Work[];
  gapAnswers: GapAnswers;
  gapAsked: Record<string, string>; // gapKey: the person who was asked why
  absences: string[];
  log: LogEntry[];
  products: Product[];
  sprayUses: SprayUse[];
  machines: Machine[];
  fills: Fill[];
  repairs: Repair[];
  samples: Sample[];
};

// A weekly report as it was sent to the owner.
export type WeeklyReport = { id: string; authorId: string; from: string; to: string; sections: Section[]; sentAt: string };

export type Action =
  | { type: 'demo/reset' }
  | { type: 'me/set'; id: string }
  | { type: 'task/add'; task: Task }
  | { type: 'task/toggle'; id: string }
  | { type: 'task/photo'; id: string; photoId: string }
  | { type: 'alert/add'; alert: Alert }
  | { type: 'alert/ack'; id: string }
  | { type: 'goal/add'; goal: Goal }
  | { type: 'goal/toggle'; id: string }
  | { type: 'voice/add'; note: VoiceNote }
  | { type: 'proposal/approve'; noteId: string; proposalId: string; task: Task | null; goal: Goal | null }
  | { type: 'proposal/reject'; noteId: string; proposalId: string }
  | { type: 'work/add'; work: Work }
  | { type: 'work/progress'; id: string; pct: number; date: string }
  | { type: 'work/waiting'; id: string; waitingFor: string | null; date: string }
  | { type: 'gap/ask'; key: string; personId: string }
  | { type: 'gap/answer'; key: string; answer: GapAnswer }
  | { type: 'report/send'; report: WeeklyReport }
  | { type: 'inbox/add'; message: InboxMessage }
  | { type: 'inbox/read'; id: string }
  | { type: 'evening/add'; update: EveningUpdate }
  | { type: 'stock/delivery'; id: string; amount: number }
  | { type: 'spray/finish'; use: SprayUse }
  | { type: 'machine/fill'; fill: Fill }
  | { type: 'machine/serviced'; id: string }
  | { type: 'repair/add'; repair: Repair }
  | { type: 'repair/next'; id: string }
  | { type: 'sample/next'; id: string; date: string }
  | { type: 'sample/decide'; id: string; decision: string; work: Work | null };
