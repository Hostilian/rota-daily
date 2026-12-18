// FAKE DEMO DATA ONLY. No real farm, person, boundary or lab value.
export const farm = { name: 'Demo Farm A', region: 'Demo region' };

export const blocks = [
  { id: 'B-01', name: 'Block 01 (demo)', trees: 1200, greenCover: [62, 63, 61, 60, 58] },
  { id: 'B-02', name: 'Block 02 (demo)', trees: 980, greenCover: [48, 49, 49, 51, 52] },
  { id: 'B-03', name: 'Block 03 (demo)', trees: 1100, greenCover: [70, 69, 68, 66, 65] },
];

export const tasks = [
  { id: 't1', text: 'Check the pump pressure at Block 02 (demo)', owner: 'Worker A (demo)', done: false },
  { id: 't2', text: 'Photograph the drip line at Block 01 (demo)', owner: 'Worker B (demo)', done: false },
  { id: 't3', text: 'Confirm the spray record for last week (demo)', owner: 'Coordinator (demo)', done: true },
];

export const alerts = [
  { id: 'a1', level: 'urgent', text: 'Demo: probe reading missing for 6 hours at Block 03', seen: false },
  { id: 'a2', level: 'info', text: 'Demo: satellite image of Block 01 ready for review', seen: true },
];

export const weekly = {
  friday: ['Demo: 3 blocks checked', 'Demo: 1 irrigation fault fixed', 'Demo: 2 photos uploaded'],
  monday: ['Demo: check Block 02 pressure first', 'Demo: review satellite change at Block 03'],
};

// Canned example output. Not produced by a live AI.
export const cannedVoice = {
  transcript: '(demo transcript) Check the pump at Block 02 tomorrow and send photos of the drip line.',
  checklist: ['Check pump at Block 02 (due Tue, demo)', 'Photo of drip line, Block 01 (due Tue, demo)'],
};
