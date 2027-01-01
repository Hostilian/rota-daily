// Live weather from IPMA's open data (https://api.ipma.pt, free, credit to IPMA). Beja is the district
// forecast IPMA publishes for the Baixo Alentejo; its warnings area is BJA.
export const IPMA_PLACE = { name: 'Beja', id: 1020500, area: 'BJA' };
const BASE = 'https://api.ipma.pt/open-data';
export const IPMA_URLS = {
  forecast: `${BASE}/forecast/meteorology/cities/daily/${IPMA_PLACE.id}.json`,
  warnings: `${BASE}/forecast/warnings/warnings_www.json`,
  types: `${BASE}/weather-type-classe.json`,
};

export type IpmaDay = { date: string; min: number | null; max: number | null; rainPct: number | null; typeId: number };
export type IpmaWarning = { type: string; level: 'yellow' | 'orange' | 'red'; start: string; end: string; text: string };
export type IpmaWeather = { issued: string | null; days: IpmaDay[]; warnings: IpmaWarning[]; types: Record<number, { en: string; pt: string }> };

const num = (x: unknown): number | null => {
  const n = typeof x === 'string' ? Number(x) : typeof x === 'number' ? x : NaN;
  return Number.isFinite(n) && n > -99 ? n : null; // IPMA writes -99 for "no value"
};

export function parseForecast(json: unknown): { issued: string | null; days: IpmaDay[] } {
  const j = json as { dataUpdate?: string; data?: Record<string, unknown>[] };
  if (!j || !Array.isArray(j.data)) throw new Error('IPMA forecast has no data');
  const days = j.data
    .filter(d => typeof d.forecastDate === 'string')
    .map(d => ({ date: d.forecastDate as string, min: num(d.tMin), max: num(d.tMax), rainPct: num(d.precipitaProb), typeId: num(d.idWeatherType) ?? 0 }));
  return { issued: j.dataUpdate ?? null, days };
}

// Sea state is left out: it never matters inland. Green means "no warning".
const RELEVANT = ['Tempo Quente', 'Tempo Frio', 'Precipitação', 'Neve', 'Trovoada', 'Vento', 'Nevoeiro'];
export const WARNING_NAMES: Record<string, string> = {
  'Tempo Quente': 'Hot weather', 'Tempo Frio': 'Cold weather', 'Precipitação': 'Rain', Neve: 'Snow', Trovoada: 'Thunderstorms', Vento: 'Wind', Nevoeiro: 'Fog',
};

export function parseWarnings(json: unknown, area = IPMA_PLACE.area): IpmaWarning[] {
  if (!Array.isArray(json)) throw new Error('IPMA warnings are not a list');
  return (json as Record<string, unknown>[])
    .filter(w => w.idAreaAviso === area && RELEVANT.includes(w.awarenessTypeName as string) && ['yellow', 'orange', 'red'].includes(w.awarenessLevelID as string))
    .map(w => ({ type: w.awarenessTypeName as string, level: w.awarenessLevelID as IpmaWarning['level'], start: w.startTime as string, end: w.endTime as string, text: (w.text as string) || '' }))
    .sort((a, b) => a.start.localeCompare(b.start));
}

export function parseTypes(json: unknown): IpmaWeather['types'] {
  const j = json as { data?: { idWeatherType: number; descWeatherTypeEN: string; descWeatherTypePT: string }[] };
  return Object.fromEntries((j?.data ?? []).map(t => [t.idWeatherType, { en: t.descWeatherTypeEN, pt: t.descWeatherTypePT }]));
}

// A night at or below 2 °C can frost a low-lying block; IPMA gives the town minimum, not the orchard floor.
export const FROST_RISK_C = 2;
export const frostNights = (days: IpmaDay[]): IpmaDay[] => days.filter(d => d.min !== null && d.min <= FROST_RISK_C);
