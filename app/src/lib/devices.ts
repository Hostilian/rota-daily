// Meters, probes and stations. A silent device makes every report built on it wrong, so it is checked first.
export type Device = { id: string; name: string; place: string; silentHours: number; batteryPct: number };

export const SILENT_HOURS = 6;
export const LOW_BATTERY_PCT = 15;

export const isSilent = (d: Device): boolean => d.silentHours >= SILENT_HOURS;
export const isLowBattery = (d: Device): boolean => d.batteryPct <= LOW_BATTERY_PCT;
