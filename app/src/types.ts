// Shapes for the demo state. Every value stored here is fake demo data.
export type Role = 'owner' | 'coordinator' | 'worker';
export type Person = { id: string; name: string; role: Role };
export type Farm = { id: string; name: string; region: string };
export type Stage = 'A' | 'B' | 'C' | 'D';
export type LatLng = [number, number];

export type Block = {
  id: string;
  name: string;
  farmId: string;
  areaHa: number;
  stage: Stage;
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

export type Upload = {
  id: string;
  authorId: string;
  blockId: string | null;
  caption: string;
  createdAt: string; // ISO
  photoId: string;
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

export type WeekPoint = { week: string; percent: number };

export type Suggestion = { id: string; text: string; authorId: string; createdAt: string };

export type State = {
  me: string;
  people: Person[];
  farms: Farm[];
  blocks: Block[];
  snapshotDates: string[];
  newestCloudFree: string;
  tasks: Task[];
  uploads: Upload[];
  alerts: Alert[];
  goals: Goal[];
  voiceNotes: VoiceNote[];
  weeklyGoalHistory: WeekPoint[];
  suggestions: Suggestion[];
  weeklyReports: WeeklyReport[];
  inbox: InboxMessage[];
  eveningUpdates: EveningUpdate[];
};

// A weekly report a coordinator or worker sends to the owner. Keys are the section titles.
export type WeeklyReport = { id: string; authorId: string; week: string; sections: Record<string, string>; sentAt: string };

export type Action =
  | { type: 'demo/reset' }
  | { type: 'me/set'; id: string }
  | { type: 'task/add'; task: Task }
  | { type: 'task/toggle'; id: string }
  | { type: 'task/photo'; id: string; photoId: string }
  | { type: 'upload/add'; upload: Upload }
  | { type: 'alert/add'; alert: Alert }
  | { type: 'alert/ack'; id: string }
  | { type: 'goal/add'; goal: Goal }
  | { type: 'goal/toggle'; id: string }
  | { type: 'block/add'; block: Block }
  | { type: 'voice/add'; note: VoiceNote }
  | { type: 'proposal/approve'; noteId: string; proposalId: string; task: Task | null; goal: Goal | null }
  | { type: 'proposal/reject'; noteId: string; proposalId: string }
  | { type: 'suggestion/add'; suggestion: Suggestion }
  | { type: 'report/send'; report: WeeklyReport }
  | { type: 'inbox/add'; message: InboxMessage }
  | { type: 'inbox/read'; id: string }
  | { type: 'evening/add'; update: EveningUpdate };
