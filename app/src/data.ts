// FAKE DEMO DATA ONLY. No real farm, person, boundary, date, photo or lab value.
// Polygons are invented field shapes in open countryside, away from any real farm of the team.
import type { Block, Person, State } from './types';

import { atTime, isoDayOffset, isoToday } from './lib/dates.ts';
export const isoDay = (offset: number): string => isoDayOffset(isoToday(), offset);

export const people: Person[] = [
  { id: 'owner', name: 'Owner', role: 'owner' },
  { id: 'coord', name: 'Benedita', role: 'coordinator' },
  { id: 'wa', name: 'Afonso', role: 'worker' },
  { id: 'wb', name: 'Xavier', role: 'worker' },
];

// Five satellite snapshots, 5 days apart. Cover values are demo numbers.
export const snapshotOffsets = [-20, -15, -10, -5, -2];

// A team with the farm's own data starts from that farm, not the example: its orchards are the blocks, and every list
// (people apart from the phone that started the team, tasks, machines, samples, reports) starts empty until the team
// adds real records. Nothing here is invented.
type FarmLike = { orchards: { id: string; name: string; hectares: number; polygon: Block['polygon'] }[] };
export function farmSeed(farm: FarmLike): State {
  return {
    me: 'owner', people: [{ id: 'owner', name: 'Owner', role: 'owner' }], snapshotDates: [], newestCloudFree: '',
    blocks: farm.orchards.map(o => ({ id: o.id, name: o.name, hectares: o.hectares, cover: [], polygon: o.polygon })),
    tasks: [], alerts: [], goals: [], weeklyReports: [], inbox: [], eveningUpdates: [], works: [], gapAnswers: {}, gapAsked: {},
    absences: [], log: [], products: [], sprayUses: [], machines: [], fills: [], repairs: [], samples: [],
  };
}
export const realFarm = (): FarmLike | null => (globalThis as { __rotaFarm?: FarmLike | null }).__rotaFarm ?? null;
const live = () => Boolean((globalThis as { __rotaLive?: boolean }).__rotaLive);
export const isRealFarm = () => realFarm() !== null;

export function seedState(): State {
  const f = realFarm();
  if (f || live()) return farmSeed(f ?? { orchards: [] });
  const dates = snapshotOffsets.map(isoDay);
  return {
    me: 'owner', // the demo opens on the owner's view: what is happening on the farm today
    people,
    snapshotDates: dates,
    newestCloudFree: isoDay(-2),
    blocks: [
      { id: 'B-01', name: 'Cerro', hectares: 30, cover: [62, 63, 61, 60, 58], polygon: [[38.64289, -7.7037], [38.6436, -7.70054], [38.64278, -7.69757], [38.63971, -7.69709], [38.63748, -7.69833], [38.63795, -7.7013], [38.63948, -7.70332]] },
      { id: 'B-02', name: 'Ribeira', hectares: 24, cover: [48, 49, 49, 51, 52], polygon: [[38.6436, -7.6964], [38.64313, -7.69335], [38.64348, -7.69019], [38.64054, -7.68979], [38.63865, -7.69213], [38.63901, -7.69457], [38.64077, -7.69609]] },
      { id: 'B-03', name: 'Moinho', hectares: 20, cover: [70, 69, 68, 66, 65], polygon: [[38.6369, -7.70323], [38.63664, -7.69874], [38.63522, -7.69709], [38.6331, -7.69815], [38.63284, -7.70181], [38.63443, -7.7037]] },
      { id: 'B-04', name: 'Chaparral', hectares: 18, cover: [55, 55, 56, 54, 31], polygon: [[38.63573, -7.6964], [38.6366, -7.69353], [38.63602, -7.69045], [38.63371, -7.68979], [38.63255, -7.69276], [38.63342, -7.69541]] },
    ],
    tasks: [
      { id: 't1', text: 'Check pump pressure', ownerId: 'wa', blockId: 'B-02', date: isoDay(0), done: true, photoIds: [] },
      { id: 't4', text: 'Clean the filters', ownerId: 'wa', blockId: 'B-02', date: isoDay(0), done: false, photoIds: [] },
      { id: 't5', text: 'Look for leaks along the drip lines', ownerId: 'wa', blockId: 'B-01', date: isoDay(0), done: false, photoIds: [] },
      { id: 't2', text: 'Photograph drip line', ownerId: 'wb', blockId: 'B-01', date: isoDay(0), done: false, photoIds: [] },
      { id: 't9', text: 'Check oil and water on Tractor 1', ownerId: 'wb', blockId: null, date: isoDay(0), done: true, photoIds: [] },
      { id: 't10', text: 'Call the pump company', ownerId: 'coord', blockId: 'B-02', date: isoDay(0), done: false, photoIds: [] },
      { id: 't6', text: 'Mow between the rows', ownerId: 'wb', blockId: 'B-04', date: isoDay(0), done: false, photoIds: [] },
      { id: 't3', text: 'Record spray log', ownerId: 'coord', blockId: null, date: isoDay(0), done: true, photoIds: [] },
      { id: 't7', text: 'Clean the filters', ownerId: 'wa', blockId: 'B-01', date: isoDay(-1), done: true, photoIds: [] },
      { id: 't8', text: 'Mow between the rows', ownerId: 'wb', blockId: 'B-03', date: isoDay(-1), done: true, photoIds: [] },
      { id: 't11', text: 'Check the valve at the end of the line', ownerId: 'wa', blockId: 'B-03', date: isoDay(-1), done: false, photoIds: [] },
    ],
    alerts: [
      { id: 'a1', level: 'urgent', text: 'Broken pipe near Ribeira, water is running', authorId: 'wb', createdAt: atTime('13:50'), acknowledged: false },
    ],
    goals: [
      { id: 'g1', text: 'Check Ribeira pump pressure first thing', ownerId: 'wa', due: isoDay(3), done: false, source: 'manual' },
      { id: 'g2', text: 'Review satellite change at Chaparral', ownerId: 'coord', due: isoDay(5), done: false, source: 'manual' },
      { id: 'g3', text: 'Finish the spray log for June', ownerId: 'wb', due: isoDay(4), done: true, source: 'manual' },
    ],
    log: [
      { at: atTime('13:50'), who: 'wb', line: { key: 'Urgent: {text}', vars: { text: 'Broken pipe near Ribeira, water is running' } } },
      { at: atTime('11:20'), who: 'coord', line: { key: 'Done: {task}', vars: { task: 'Record spray log' } } },
      { at: atTime('10:15'), who: 'coord', line: { key: '{place}, {kind}: {stage}', vars: { place: 'Cerro', kind: 'Soil', stage: 'Results are in' } } },
      { at: atTime('09:05'), who: 'coord', line: { key: 'Asked {name} why {place} was off its water plan', vars: { name: 'Afonso', place: 'Ribeira' } } },
      { at: atTime('07:42'), who: 'wa', line: { key: 'Message: {text}', vars: { text: 'Pump at Ribeira is slow this morning, I am checking the filter.' } } },
      { at: atTime('07:15'), who: 'wa', line: { key: 'Done: {task}, {place}', vars: { task: 'Check pump pressure', place: 'Ribeira' } } },
      { at: atTime('06:50'), who: 'wb', line: { key: '{machine}: {litres} L at {hours} hours', vars: { machine: 'Tractor 1', litres: 90, hours: 4192 } } },
      { at: atTime('06:40'), who: 'wb', line: { key: 'Done: {task}', vars: { task: 'Check oil and water on Tractor 1' } } },
    ],
    weeklyReports: [
      {
        id: 'w1',
        authorId: 'coord',
        from: '2027-06-16',
        to: '2027-06-22',
        sentAt: `${isoDay(-8)}T17:10:00.000Z`,
        sections: [
          { title: 'Water last week', lines: [{ key: '{name}: {applied} of {plan} m³/ha ({gap}%). {reason}. {makeUp}', vars: { name: 'Ribeira', applied: 240, plan: 315, gap: '-24', reason: 'Pump or generator stopped', makeUp: 'The missing water will be made up' } }] },
          { title: 'Started (% done)', lines: [{ key: '{work}: {pct}% ({who})', vars: { work: 'Repair the fence at Chaparral', pct: 15, who: 'Fencing company' } }] },
          { title: 'Completed', lines: [{ key: '{task}, {block}', vars: { task: 'Mow between the rows', block: 'Cerro' } }] },
          { title: 'Items needed', lines: [{ key: '{work}: {waiting}', vars: { work: 'Repair the fence at Chaparral', waiting: 'Fence posts, no delivery date yet' } }] },
          { title: 'Main concerns', lines: [{ key: 'Ribeira is behind on water because of the pump repair' }] },
          { title: 'Absences and events', lines: [{ key: 'Safety training on Thursday afternoon' }] },
        ],
      },
    ],
    works: [
      { id: 'k1', text: 'Clean every filter', term: 'Short term', who: 'Team', pct: 40, movedOn: isoDay(0), waitingFor: null, ownerDecides: false },
      { id: 'k2', text: 'Replace the old drip lines in Cerro', term: 'Medium term', who: 'Team', pct: 35, movedOn: isoDay(-3), waitingFor: null, ownerDecides: false },
      { id: 'k3', text: 'Repair the fence at Chaparral', term: 'Medium term', who: 'Fencing company', pct: 15, movedOn: isoDay(-21), waitingFor: 'Fence posts, no delivery date yet', ownerDecides: false },
      { id: 'k4', text: 'New roof for the pump shed', term: 'Long term', who: 'Building company', pct: 0, movedOn: isoDay(-6), waitingFor: 'Yes or no to the quote of €480', ownerDecides: true },
      { id: 'k5', text: 'Service the mower', term: 'Short term', who: 'Team', pct: 100, movedOn: isoDay(-1), waitingFor: null, ownerDecides: false },
    ],
    gapAnswers: { 'S2|2027-06-14': { reason: 'Pump or generator stopped', makeUp: true, authorId: 'wa', date: '2027-06-22' } },
    gapAsked: { 'S2|2027-06-21': 'wa' },
    absences: ['Xavier on leave, 7 to 9 July', 'Safety training on Thursday afternoon'],
    products: [
      // Invented label values. A real authorisation number and intervals come from the product label.
      { id: 'pa', name: 'Fungicide', unit: 'L', stock: 64, plantProtection: true, authNo: 'EX-0001', reentryHours: 24, preHarvestDays: 30 },
      { id: 'pb', name: 'Potassium leaf feed', unit: 'kg', stock: 110 },
      { id: 'pc', name: 'Water conditioner', unit: 'kg', stock: 12 },
    ],
    sprayUses: [
      { code: 'T-07', date: isoDay(-1), used: { pb: 57 } },
      { code: 'T-06', date: isoDay(-12), used: { pb: 55 } },
    ],
    machines: [
      { id: 'm1', name: 'Tractor 1', hours: 4192, nextService: 4180, serviceEvery: 500 },
      { id: 'm2', name: 'Tractor 2', hours: 1640, nextService: 1670, serviceEvery: 500 },
      { id: 'm3', name: 'Generator 1', hours: 930, nextService: 1000, serviceEvery: 250 },
      { id: 'm4', name: 'Telehandler', hours: 2310, nextService: 2500, serviceEvery: 500 },
    ],
    fills: [
      { id: 'f1', machineId: 'm1', litres: 90, hours: 4192, date: isoDay(0), perHour: 9 },
      { id: 'f2', machineId: 'm2', litres: 105, hours: 1640, date: isoDay(-1), perHour: 7.5 },
      { id: 'f3', machineId: 'm3', litres: 64, hours: 930, date: isoDay(-3), perHour: 3.2 },
      { id: 'f4', machineId: 'm4', litres: 58, hours: 2310, date: isoDay(-2), perHour: 5.8 },
    ],
    repairs: [
      { id: 'r1', text: 'Fertilizer pump trips the switch', place: 'Ribeira', reportedOn: isoDay(-5), stage: 0 },
      { id: 'r2', text: 'Valve 4 does not close', place: 'Moinho', reportedOn: isoDay(-9), stage: 1 },
      { id: 'r3', text: 'Broken field cable replaced', place: 'Cerro', reportedOn: isoDay(-41), stage: 2 },
    ],
    samples: [
      { id: 's1', kind: 'Soil', place: 'Cerro', points: 10, bags: [41, 42, 43], stage: 4, movedOn: isoDay(0), decision: null },
      { id: 's2', kind: 'Leaves', place: 'Ribeira', points: 8, bags: [44], stage: 1, movedOn: isoDay(-6), decision: null },
      { id: 's3', kind: 'Leaves', place: 'Moinho', points: 8, bags: [45], stage: 3, movedOn: isoDay(-5), decision: null },
      { id: 's4', kind: 'Leaves', place: 'Chaparral', points: 8, bags: [46], stage: 0, movedOn: isoDay(0), decision: null },
      { id: 's5', kind: 'Soil', place: 'Chaparral', points: 10, bags: [47, 48, 49], stage: 0, movedOn: isoDay(0), decision: null },
    ],
    inbox: [{ id: 'm1', authorId: 'wa', lines: [{ id: 'm1-1', kind: 'note', blockId: 'B-02', personId: null, line: { key: 'Pump at Ribeira is slow this morning, I am checking the filter.' } }], createdAt: atTime('07:42'), read: false }],
    eveningUpdates: [
      { id: 'e1', authorId: 'coord', date: isoDay(-2), text: 'Order a spare filter for Ribeira' },
      { id: 'e2', authorId: 'coord', date: isoDay(-1), text: 'Confirm the new timer setting at Moinho' },
    ],
  };
}
