import type { Line, Section } from './lib/weeklyReport';
import type { SpokenLine } from './lib/voice';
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
  vars?: Line['vars']; // for a task the app worded itself, so it reads in both languages
  ownerId: string;
  blockId: string | null;
  date: string; // YYYY-MM-DD
  done: boolean;
  photoIds: string[];
  dropped?: { reason: string; date: string; by: string }; // closed without doing it; a reason is required
  start?: string; // HH:MM, for a crew
  leadId?: string; // who leads the crew on this job
  rows?: number; // rows the crew has finished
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

// One line of a spoken report. The words, or the line the change wrote in today's list.
export type ReportLine = { id: string; kind: SpokenLine['kind'] | 'request'; blockId: string | null; personId: string | null; line: Line };

// What somebody said in one go, as a card for the coordinator.
export type InboxMessage = { id: string; authorId: string; lines: ReportLine[]; createdAt: string; read: boolean };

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
  | { type: 'person/add'; person: Person }
  | { type: 'person/rename'; id: string; name: string }
  | { type: 'team/fresh' } // a new team clears the example day-to-day lists; blocks, products and machines stay
  | { type: 'task/add'; task: Task }
  | { type: 'task/toggle'; id: string; done?: boolean } // done: set to this; missing: flip (shared phones always send it)
  | { type: 'task/drop'; id: string; reason: string; date: string; by: string }
  | { type: 'task/photo'; id: string; photoId: string }
  | { type: 'task/row'; id: string } // one more row finished
  | { type: 'alert/add'; alert: Alert }
  | { type: 'alert/ack'; id: string; task: Task | null }
  | { type: 'goal/add'; goal: Goal }
  | { type: 'goal/toggle'; id: string; done?: boolean }
  | { type: 'work/add'; work: Work }
  | { type: 'work/progress'; id: string; pct: number; date: string }
  | { type: 'work/goOn'; id: string; date: string }
  | { type: 'work/decide'; id: string; waitingFor: string | null; date: string; message: InboxMessage }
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
