// FAKE DEMO DATA ONLY. No real farm, person, boundary, date, photo or lab value.
// Polygons are invented rectangles in open countryside, away from any real farm of the team.
import type { LatLng, Person, State } from './types';

import { demoNow, isoDayOffset, isoToday } from './lib/dates.ts';
export const isoDay = (offset: number): string => isoDayOffset(isoToday(), offset);

const rect = (lat: number, lng: number, size = 0.006): LatLng[] => [
  [lat, lng],
  [lat, lng + size],
  [lat - size, lng + size],
  [lat - size, lng],
];

export const people: Person[] = [
  { id: 'owner', name: 'Owner', role: 'owner' },
  { id: 'coord', name: 'Coordinator', role: 'coordinator' },
  { id: 'wa', name: 'Worker A', role: 'worker' },
  { id: 'wb', name: 'Worker B', role: 'worker' },
];

// Five satellite snapshots, 5 days apart. Cover values are demo numbers.
export const snapshotOffsets = [-20, -15, -10, -5, -2];

export function seedState(): State {
  const dates = snapshotOffsets.map(isoDay);
  return {
    me: 'wa', // the day starts with a worker's tasks
    people,
    snapshotDates: dates,
    newestCloudFree: isoDay(-2),
    blocks: [
      { id: 'B-01', name: 'Block 01', cover: [62, 63, 61, 60, 58], polygon: rect(38.6436, -7.7037) },
      { id: 'B-02', name: 'Block 02', cover: [48, 49, 49, 51, 52], polygon: rect(38.6436, -7.6957) },
      { id: 'B-03', name: 'Block 03', cover: [70, 69, 68, 66, 65], polygon: rect(38.6366, -7.7037) },
      { id: 'B-04', name: 'Block 04', cover: [55, 55, 56, 54, 31], polygon: rect(38.6366, -7.6957) },
    ],
    tasks: [
      { id: 't1', text: 'Check pump pressure', ownerId: 'wa', blockId: 'B-02', date: isoDay(0), done: true, photoIds: [] },
      { id: 't4', text: 'Clean the filters', ownerId: 'wa', blockId: 'B-02', date: isoDay(0), done: false, photoIds: [] },
      { id: 't5', text: 'Look for leaks along the drip lines', ownerId: 'wa', blockId: 'B-01', date: isoDay(0), done: false, photoIds: [] },
      { id: 't2', text: 'Photograph drip line', ownerId: 'wb', blockId: 'B-01', date: isoDay(0), done: false, photoIds: [] },
      { id: 't6', text: 'Mow between the rows', ownerId: 'wb', blockId: 'B-04', date: isoDay(0), done: false, photoIds: [] },
      { id: 't3', text: 'Record spray log', ownerId: 'coord', blockId: null, date: isoDay(0), done: true, photoIds: [] },
      { id: 't7', text: 'Clean the filters', ownerId: 'wa', blockId: 'B-01', date: isoDay(-1), done: true, photoIds: [] },
      { id: 't8', text: 'Mow between the rows', ownerId: 'wb', blockId: 'B-03', date: isoDay(-1), done: true, photoIds: [] },
    ],
    alerts: [
      { id: 'a1', level: 'urgent', text: 'Broken pipe near Block 02, water is running', authorId: 'wb', createdAt: demoNow().toISOString(), acknowledged: false },
    ],
    goals: [
      { id: 'g1', text: 'Check Block 02 pump pressure first thing', ownerId: 'wa', due: isoDay(3), done: false, source: 'manual' },
      { id: 'g2', text: 'Review satellite change at Block 04', ownerId: 'coord', due: isoDay(5), done: false, source: 'manual' },
      { id: 'g3', text: 'Finish the spray log for June', ownerId: 'wb', due: isoDay(4), done: true, source: 'manual' },
    ],
    voiceNotes: [],
    weeklyReports: [
      {
        id: 'w1',
        authorId: 'coord',
        from: '2027-06-21',
        to: '2027-06-27',
        sentAt: `${isoDay(-5)}T17:10:00.000Z`,
        sections: [
          { title: 'Water last week', lines: [{ key: '{name}: {applied} of {plan} m³/ha ({gap}%). {reason}. {makeUp}', vars: { name: 'System 2', applied: 240, plan: 315, gap: '-24', reason: 'Pump or generator stopped', makeUp: 'The missing water will be made up' } }] },
          { title: 'Started (% done)', lines: [{ key: '{work}: {pct}% ({who})', vars: { work: 'Repair the fence at Block 04', pct: 15, who: 'Contractor A' } }] },
          { title: 'Completed', lines: [{ key: '{task}, {block}', vars: { task: 'Mow between the rows', block: 'Block 01' } }] },
          { title: 'Items needed', lines: [{ key: '{work}: {waiting}', vars: { work: 'Repair the fence at Block 04', waiting: 'Fence posts, no delivery date yet' } }] },
          { title: 'Main concerns', lines: [{ key: 'System 2 is behind on water because of the pump repair' }] },
          { title: 'Absences and events', lines: [{ key: 'Safety training on Thursday afternoon' }] },
        ],
      },
    ],
    works: [
      { id: 'k1', text: 'Clean every filter', term: 'Short term', who: 'Team', pct: 40, movedOn: isoDay(0), waitingFor: null, ownerDecides: false },
      { id: 'k2', text: 'Replace the old drip lines in Block 01', term: 'Medium term', who: 'Team', pct: 35, movedOn: isoDay(-3), waitingFor: null, ownerDecides: false },
      { id: 'k3', text: 'Repair the fence at Block 04', term: 'Medium term', who: 'Contractor A', pct: 15, movedOn: isoDay(-21), waitingFor: 'Fence posts, no delivery date yet', ownerDecides: false },
      { id: 'k4', text: 'New roof for the pump shed', term: 'Long term', who: 'Contractor B', pct: 0, movedOn: isoDay(-6), waitingFor: 'Yes or no to the quote of €480', ownerDecides: true },
      { id: 'k5', text: 'Service the mower', term: 'Short term', who: 'Team', pct: 100, movedOn: isoDay(-1), waitingFor: null, ownerDecides: false },
    ],
    gapAnswers: { 'S2|2027-06-14': { reason: 'Pump or generator stopped', makeUp: true, authorId: 'wa', date: '2027-06-22' } },
    gapAsked: { 'S2|2027-06-21': 'wa' },
    absences: ['Worker B on leave, 7 to 9 July', 'Safety training on Thursday afternoon'],
    products: [
      { id: 'pa', name: 'Product A (fungicide)', unit: 'L', stock: 64 },
      { id: 'pb', name: 'Product B (leaf feed)', unit: 'kg', stock: 110 },
      { id: 'pc', name: 'Product C (water conditioner)', unit: 'kg', stock: 12 },
    ],
    sprayUses: [{ code: 'T-07', date: isoDay(-1), used: { pb: 57 } }],
    machines: [
      { id: 'm1', name: 'Tractor 1', hours: 4192, nextService: 4180, serviceEvery: 500 },
      { id: 'm2', name: 'Tractor 2', hours: 1640, nextService: 1670, serviceEvery: 500 },
      { id: 'm3', name: 'Generator 1', hours: 930, nextService: 1000, serviceEvery: 250 },
    ],
    fills: [{ id: 'f1', machineId: 'm1', litres: 90, hours: 4192, date: isoDay(-1), perHour: 9 }],
    repairs: [
      { id: 'r1', text: 'Fertilizer pump trips the switch', place: 'System 2', reportedOn: isoDay(-5), stage: 0 },
      { id: 'r2', text: 'Valve 4 does not close', place: 'System 3', reportedOn: isoDay(-9), stage: 1 },
      { id: 'r3', text: 'Broken field cable replaced', place: 'System 1', reportedOn: isoDay(-41), stage: 2 },
    ],
    inbox: [{ id: 'm1', authorId: 'wa', text: 'Pump at Block 02 is slow this morning, I am checking the filter.', createdAt: demoNow().toISOString(), read: false }],
    eveningUpdates: [
      { id: 'e1', authorId: 'coord', date: isoDay(-2), text: 'Order a spare filter for System 2' },
      { id: 'e2', authorId: 'coord', date: isoDay(-1), text: 'Confirm the new timer setting on System 3' },
    ],
  };
}
