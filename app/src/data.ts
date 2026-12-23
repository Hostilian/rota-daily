// FAKE DEMO DATA ONLY. No real farm, person, boundary, date, photo or lab value.
// Polygons are invented rectangles near a public Alentejo basemap location.
import type { Farm, LatLng, Person, State } from './types';

import { isoDayOffset, isoToday } from './lib/dates.ts';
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
  { id: 'owner', name: 'Owner (demo)', role: 'owner' },
  { id: 'coord', name: 'Coordinator (demo)', role: 'coordinator' },
  { id: 'wa', name: 'Worker A (demo)', role: 'worker' },
  { id: 'wb', name: 'Worker B (demo)', role: 'worker' },
];

// Five satellite snapshots, 5 days apart. Cover values are demo numbers.
export const snapshotOffsets = [-20, -15, -10, -5, -2];

export function seedState(): State {
  const dates = snapshotOffsets.map(isoDay);
  return {
    me: 'coord',
    people,
    farms,
    snapshotDates: dates,
    newestCloudFree: isoDay(-2),
    blocks: [
      { id: 'B-01', name: 'Block 01 (demo)', farmId: 'farm-a', areaHa: 4.2, stage: 'B', cover: [62, 63, 61, 60, 58], polygon: rect(38.5725, -7.9125) },
      { id: 'B-02', name: 'Block 02 (demo)', farmId: 'farm-a', areaHa: 3.1, stage: 'A', cover: [48, 49, 49, 51, 57], polygon: rect(38.5725, -7.9045) },
      { id: 'B-03', name: 'Block 03 (demo)', farmId: 'farm-a', areaHa: 5.0, stage: 'C', cover: [70, 69, 68, 66, 65], polygon: rect(38.5655, -7.9125) },
      { id: 'B-04', name: 'Block 04 (demo)', farmId: 'farm-a', areaHa: 2.6, stage: 'B', cover: [55, 55, 56, 54, 49], polygon: rect(38.5655, -7.9045) },
    ],
    tasks: [
      { id: 't1', text: 'Check pump pressure (demo)', ownerId: 'wa', blockId: 'B-02', date: isoDay(0), done: false, photoIds: [] },
      { id: 't2', text: 'Photograph drip line (demo)', ownerId: 'wb', blockId: 'B-01', date: isoDay(0), done: false, photoIds: [] },
      { id: 't3', text: 'Record spray log (demo)', ownerId: 'coord', blockId: null, date: isoDay(0), done: true, photoIds: [] },
    ],
    uploads: [],
    alerts: [
      { id: 'a1', level: 'urgent', text: 'Demo: soil probe reading missing for 6 hours at Block 03', authorId: 'wa', createdAt: new Date().toISOString(), acknowledged: false },
      { id: 'a2', level: 'info', text: 'Demo: new satellite snapshot ready for review', authorId: 'coord', createdAt: new Date().toISOString(), acknowledged: true },
    ],
    goals: [
      { id: 'g1', text: 'Check Block 02 pump pressure first thing (demo)', ownerId: 'wa', due: isoDay(3), done: false, source: 'manual' },
      { id: 'g2', text: 'Review satellite change at Block 04 (demo)', ownerId: 'coord', due: isoDay(5), done: false, source: 'manual' },
      { id: 'g3', text: 'Upload drip line photos for all blocks (demo)', ownerId: 'wb', due: isoDay(4), done: true, source: 'manual' },
    ],
    voiceNotes: [],
    suggestions: [],
    weeklyReports: [],
    inbox: [{ id: 'm1', authorId: 'wa', text: 'Demo: pump at Block 02 is slow this morning, I am checking the filter.', createdAt: new Date().toISOString(), read: false }],
    eveningUpdates: [],
    weeklyGoalHistory: [
      { week: 'Wk 1', percent: 55 },
      { week: 'Wk 2', percent: 62 },
      { week: 'Wk 3', percent: 70 },
      { week: 'Wk 4', percent: 68 },
      { week: 'Wk 5', percent: 80 },
      { week: 'Wk 6', percent: 75 },
    ],
  };
}
