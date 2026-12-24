// FAKE DEMO DATA ONLY. No real farm, person, boundary, date, photo or lab value.
// Polygons are invented rectangles near a public Alentejo basemap location.
import type { Farm, LatLng, Person, State } from './types';

import { demoNow, isoDayOffset, isoToday } from './lib/dates.ts';
export const isoDay = (offset: number): string => isoDayOffset(isoToday(), offset);

const rect = (lat: number, lng: number, size = 0.006): LatLng[] => [
  [lat, lng],
  [lat, lng + size],
  [lat - size, lng + size],
  [lat - size, lng],
];

export const farms: Farm[] = [{ id: 'farm-a', name: 'Demo Farm A', region: 'Demo region' }];
export const demoCentre: LatLng = [38.57, -7.91];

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
    farms,
    snapshotDates: dates,
    newestCloudFree: isoDay(-2),
    blocks: [
      { id: 'B-01', name: 'Block 01', farmId: 'farm-a', areaHa: 4.2, stage: 'B', cover: [62, 63, 61, 60, 58], polygon: rect(38.5725, -7.9125) },
      { id: 'B-02', name: 'Block 02', farmId: 'farm-a', areaHa: 3.1, stage: 'A', cover: [48, 49, 49, 51, 52], polygon: rect(38.5725, -7.9045) },
      { id: 'B-03', name: 'Block 03', farmId: 'farm-a', areaHa: 5.0, stage: 'C', cover: [70, 69, 68, 66, 65], polygon: rect(38.5655, -7.9125) },
      { id: 'B-04', name: 'Block 04', farmId: 'farm-a', areaHa: 2.6, stage: 'B', cover: [55, 55, 56, 54, 31], polygon: rect(38.5655, -7.9045) },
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
    uploads: [],
    alerts: [
      { id: 'a1', level: 'urgent', text: 'Soil probe silent for 6 hours at Block 03', authorId: 'wa', createdAt: demoNow().toISOString(), acknowledged: false },
      { id: 'a2', level: 'info', text: 'New satellite snapshot ready for review', authorId: 'coord', createdAt: demoNow().toISOString(), acknowledged: true },
    ],
    goals: [
      { id: 'g1', text: 'Check Block 02 pump pressure first thing', ownerId: 'wa', due: isoDay(3), done: false, source: 'manual' },
      { id: 'g2', text: 'Review satellite change at Block 04', ownerId: 'coord', due: isoDay(5), done: false, source: 'manual' },
      { id: 'g3', text: 'Finish the spray log for June', ownerId: 'wb', due: isoDay(4), done: true, source: 'manual' },
    ],
    voiceNotes: [],
    suggestions: [],
    weeklyReports: [
      {
        id: 'w1',
        authorId: 'coord',
        week: 'Week 25 · 21/06 to 27/06',
        sentAt: `${isoDay(-5)}T17:10:00.000Z`,
        sections: {
          'Week and dates': 'Week 25 · 21/06 to 27/06',
          'Planned for next week': 'Clean every filter before the weekend',
          'Started (% done)': 'Fence repair (10%)',
          'Completed': 'Mowing in Blocks 01 and 02',
          'Items needed': 'Spare filter for System 2',
          'Main concerns': 'System 2 is behind on water because of the pump repair',
          'Absences and events': 'Safety training on Thursday afternoon',
        },
      },
    ],
    inbox: [{ id: 'm1', authorId: 'wa', text: 'Pump at Block 02 is slow this morning, I am checking the filter.', createdAt: demoNow().toISOString(), read: false }],
    eveningUpdates: [
      { id: 'e1', authorId: 'coord', date: isoDay(-2), text: 'Order a spare filter for System 2' },
      { id: 'e2', authorId: 'coord', date: isoDay(-1), text: 'Confirm the new timer setting on System 3' },
    ],
    weeklyGoalHistory: [
      { week: 'Wk 20', percent: 55 },
      { week: 'Wk 21', percent: 62 },
      { week: 'Wk 22', percent: 70 },
      { week: 'Wk 23', percent: 68 },
      { week: 'Wk 24', percent: 80 },
      { week: 'Wk 25', percent: 75 },
    ],
  };
}
