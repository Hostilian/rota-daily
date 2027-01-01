// Watering that leaves room for rain, as tested in rota-unica-rd research/ready-sites-coldroom-water-2026-12-29 (run.py, pass).
// Each day of the week: the ten-year average need for this week beyond rain, divided by 7, plus one seventh of what the soil is
// short of less 10 mm. Over the week that is: average need + soil shortfall - 10 mm. The 10 mm stays empty for rain.
// Season: 26 weeks from 1 April. Need = 0.9 x reference evaporation (full tree cover).
import { WEEKLY_NEED_MM } from './rainRoomTable.ts';

export const RAIN_ROOM_MM = 10;
export const READING_DAYS = 7; // the rule needs this week's soil reading
export type SoilReading = { shortMm: number; on: string; shallow: boolean };

const dayNumber = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 86400000;

// Which of the 26 season weeks a day falls in, or null outside 1 April to 29 September.
export function seasonWeek(day: string, weeks = WEEKLY_NEED_MM.length): number | null {
  const w = Math.floor((dayNumber(day) - dayNumber(`${day.slice(0, 4)}-04-01`)) / 7);
  return w >= 0 && w < weeks ? w : null;
}

export const weekWater = (averageNeedMm: number, shortMm: number): number => Math.max(0, averageNeedMm + shortMm - RAIN_ROOM_MM);

export type Suggestion =
  | { kind: 'out-of-season' }
  | { kind: 'no-reading' } // none, a wrong number, or older than a week
  | { kind: 'shallow' } // not safe on shallow soil: no number
  | { kind: 'water'; mm: number; m3PerHa: number; averageMm: number; shortMm: number };

export function suggest(today: string, reading: SoilReading | null, table: number[] = WEEKLY_NEED_MM): Suggestion {
  const w = seasonWeek(today, table.length);
  if (w === null) return { kind: 'out-of-season' };
  if (!reading || !Number.isFinite(reading.shortMm) || reading.shortMm < 0) return { kind: 'no-reading' };
  const age = dayNumber(today) - dayNumber(reading.on);
  if (!(age >= 0 && age < READING_DAYS)) return { kind: 'no-reading' };
  if (reading.shallow) return { kind: 'shallow' };
  const mm = Math.round(weekWater(table[w], reading.shortMm));
  return { kind: 'water', mm, m3PerHa: mm * 10, averageMm: table[w], shortMm: reading.shortMm };
}
