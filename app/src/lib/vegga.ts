// Water used, from a VEGGA export. VEGGA (the farm's irrigation controllers and their water meters) has no API the
// farm can use today, but its web portal exports history as Excel: per sector, per water meter ("contadores"), flow
// and general. This reads those sheets on the phone; nothing is uploaded. Times are kept as the controller wrote them:
// the export does not say its time zone. A missing value stays missing; nothing is filled in or converted.
// Column names follow the six layouts seen in the farm's own exports (see the project's tools/vegga_export_inspect.py).

export const LAYOUTS = {
  sector_es: ['Desde', 'Hasta', 'Sector', 'Nombre', 'Tiempo (hh:mm)', 'Volumen', 'Unidades'],
  counter_es: ['Desde', 'Hasta', 'Sensor', 'Nombre', 'Volumen', 'Fuga', 'Unidades', 'Media Caudal', 'Unidades Caudal'],
  flow_es: ['Desde', 'Hasta', 'Sensor', 'Nombre', 'Media', 'Unidades'],
  general_es: ['Desde', 'Hasta', 'Tiempo de riego (hh:mm:ss)', 'Motor 1 (hh:mm:ss)', 'Motor 2 (hh:mm:ss)'],
  bulk_es: ['Desde', 'Hasta', 'Equipo', 'Número de serie', 'Nombre de equipo', 'Sector', 'Nombre del sector', 'Tiempo (hh:mm:ss)', 'Volumen (m3)'],
  sector_pt: ['De', 'Até', 'Dispositivo', 'Nome do dispositivo', 'Setor', 'Nome do setor', 'Tempo (hh:mm:ss)', 'Volume (m³)'],
} as const;
export type Layout = keyof typeof LAYOUTS;

type Cell = string | number | boolean | Date | null | undefined;

// The header row is a few rows down, under the export's title lines.
export function findLayout(rows: Cell[][]): { layout: Layout; header: number; col: Record<string, number> } | null {
  for (let i = 0; i < Math.min(rows.length, 8); i++) {
    const names = rows[i].map(c => (typeof c === 'string' ? c.trim() : ''));
    const fits = (Object.keys(LAYOUTS) as Layout[]).filter(k => LAYOUTS[k].every(f => names.includes(f)));
    if (fits.length === 1) return { layout: fits[0], header: i, col: Object.fromEntries(names.map((n, j) => [n, j]).filter(([n]) => n)) };
  }
  return null;
}

// A day as the controller wrote it: Excel dates arrive as Date objects holding the wall-clock time, or as day numbers.
export function dayOf(c: Cell): string | null {
  if (c instanceof Date && !Number.isNaN(c.getTime())) return c.toISOString().slice(0, 10);
  if (typeof c === 'number' && c > 20000 && c < 80000) return new Date(Date.UTC(1899, 11, 30) + Math.floor(c) * 86400000).toISOString().slice(0, 10);
  if (typeof c === 'string' && /^\d{4}-\d{2}-\d{2}/.test(c)) return c.slice(0, 10);
  if (typeof c === 'string' && /^\d{2}\/\d{2}\/\d{4}/.test(c)) return `${c.slice(6, 10)}-${c.slice(3, 5)}-${c.slice(0, 2)}`;
  return null;
}

const num = (c: Cell): number | null => {
  if (typeof c === 'number' && Number.isFinite(c)) return c;
  if (typeof c === 'string' && c.trim() && Number.isFinite(Number(c.replace(',', '.')))) return Number(c.replace(',', '.'));
  return null;
};
const text = (c: Cell) => (c === null || c === undefined ? '' : String(c).trim());

// One sector or one water meter: water per day, and for meters the leak the controller counted.
export type Channel = {
  key: string; device: string; name: string; kind: 'sector' | 'meter'; unit: string;
  volume: Record<string, number>; leak: Record<string, number>;
  flowReal: number[]; flowPlanned: number[];
};
export type Summary = { layout: Layout; sheet: string; rows: number; skipped: number; from: string | null; to: string | null; channels: Channel[] };

export const KEEP_DAYS = 60;

export function summarize(rows: Cell[][], sheet = '', keepDays = KEEP_DAYS): Summary | null {
  const found = findLayout(rows);
  if (!found) return null;
  const { layout, header, col } = found;
  if (layout === 'flow_es' || layout === 'general_es') return { layout, sheet, rows: Math.max(0, rows.length - header - 1), skipped: 0, from: null, to: null, channels: [] };
  const L = LAYOUTS[layout];
  const [fromCol, toCol] = [col[L[0]], col[L[1]]];
  const pick = {
    sector_es: { device: null, deviceName: null, id: 'Sector', sectorName: 'Nombre', volume: 'Volumen', unit: 'Unidades' },
    counter_es: { device: null, deviceName: null, id: 'Sensor', sectorName: 'Nombre', volume: 'Volumen', unit: 'Unidades' },
    bulk_es: { device: 'Equipo', deviceName: 'Nombre de equipo', id: 'Sector', sectorName: 'Nombre del sector', volume: 'Volumen (m3)', unit: null },
    sector_pt: { device: 'Dispositivo', deviceName: 'Nome do dispositivo', id: 'Setor', sectorName: 'Nome do setor', volume: 'Volume (m³)', unit: null },
  }[layout];
  const channels = new Map<string, Channel>();
  let count = 0, skipped = 0, first: string | null = null, last: string | null = null;
  for (const r of rows.slice(header + 1)) {
    if (!r.some(c => c !== null && c !== undefined && c !== '')) continue;
    count++;
    const day = dayOf(r[fromCol]) ?? dayOf(r[toCol]);
    const volume = num(r[col[pick.volume]]);
    const id = text(r[col[pick.id]]);
    if (!day || volume === null || !id) { skipped++; continue; }
    const device = pick.deviceName ? text(r[col[pick.deviceName]]) || text(r[col[pick.device!]]) : sheet;
    const key = `${pick.device ? text(r[col[pick.device]]) : sheet}|${id}`;
    const unit = pick.unit ? text(r[col[pick.unit]]) : 'm³';
    let ch = channels.get(key);
    if (!ch) {
      ch = { key, device, name: text(r[col[pick.sectorName]]) || id, kind: layout === 'counter_es' ? 'meter' : 'sector', unit: unit === 'm3' ? 'm³' : unit, volume: {}, leak: {}, flowReal: [], flowPlanned: [] };
      channels.set(key, ch);
    }
    ch.volume[day] = (ch.volume[day] ?? 0) + volume;
    if (layout === 'counter_es') { const leak = num(r[col['Fuga']]); if (leak !== null) ch.leak[day] = (ch.leak[day] ?? 0) + leak; }
    if (layout === 'bulk_es' && col['C.Real'] !== undefined && col['C.Previsto'] !== undefined) {
      const real = num(r[col['C.Real']]), planned = num(r[col['C.Previsto']]);
      if (real !== null && planned !== null && planned > 0 && volume > 0) { ch.flowReal.push(real); ch.flowPlanned.push(planned); }
    }
    if (!first || day < first) first = day;
    if (!last || day > last) last = day;
  }
  // Only the last weeks are kept on the phone.
  if (last) {
    const cut = new Date(Date.parse(`${last}T00:00:00Z`) - keepDays * 86400000).toISOString().slice(0, 10);
    for (const ch of channels.values()) {
      for (const d of Object.keys(ch.volume)) if (d <= cut) delete ch.volume[d];
      for (const d of Object.keys(ch.leak)) if (d <= cut) delete ch.leak[d];
      ch.flowReal = ch.flowReal.slice(-200); ch.flowPlanned = ch.flowPlanned.slice(-200);
    }
  }
  return { layout, sheet, rows: count, skipped, from: first, to: last, channels: [...channels.values()].sort((a, b) => a.device.localeCompare(b.device) || a.name.localeCompare(b.name, undefined, { numeric: true })) };
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

export function lastDays(rec: Record<string, number>, to: string, days: number): number {
  const from = new Date(Date.parse(`${to}T00:00:00Z`) - (days - 1) * 86400000).toISOString().slice(0, 10);
  return sum(Object.entries(rec).filter(([d]) => d >= from && d <= to).map(([, v]) => v));
}

export const lastWatered = (ch: Channel): string | null => Object.entries(ch.volume).filter(([, v]) => v > 0).map(([d]) => d).sort().pop() ?? null;

// How far the measured flow was from the planned flow, as a percentage, over the runs kept. Null when not recorded.
export function flowGap(ch: Channel): number | null {
  if (!ch.flowPlanned.length) return null;
  return Math.round(((sum(ch.flowReal) - sum(ch.flowPlanned)) / sum(ch.flowPlanned)) * 100);
}

export const FLOW_GAP_WARN = 15;
