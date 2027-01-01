// The newest Sentinel-2 image over each block, read straight from the free open archive: Earth Search (Element 84)
// lists the images and the AWS open data bucket serves them as cloud-optimised GeoTIFFs. No account, no key, no cost.
// For each block the phone reads only the few pixels inside its outline (red, near infrared and the scene
// classification), keeps the pixels the classification calls vegetation or bare soil, and works out NDVI.
// Green cover here means the share of those pixels with NDVI of 0.4 or more. A block under cloud gets no number.
import proj4 from 'proj4';
import type { LatLng } from '../types.ts';

export const STAC_SEARCH = 'https://earth-search.aws.element84.com/v1/search';
export const GREEN_NDVI = 0.4;
export const MIN_CLEAR = 0.6; // at least this share of a block's pixels must be clear to give a reading
const CLEAR_CLASSES = new Set([4, 5]); // SCL: 4 vegetation, 5 not vegetated (bare soil between rows)

export type Scene = { id: string; date: string; cloud: number | null; epsg: number; red: string; nir: string; scl: string; scale: number; offset: number };
export type Reading = { scene: string; date: string; clear: number; ndvi: number | null; green: number | null };

type StacItem = {
  id: string;
  properties: Record<string, unknown>;
  assets: Record<string, { href: string; 'raster:bands'?: { scale?: number; offset?: number }[] }>;
};

// Newest first. An image missing a band or its projection is left out rather than guessed.
export function parseScenes(json: unknown): Scene[] {
  const items = ((json as { features?: StacItem[] })?.features ?? []);
  const out: Scene[] = [];
  for (const it of items) {
    const p = it.properties ?? {};
    const epsg = Number(p['proj:epsg'] ?? String(p['proj:code'] ?? '').replace('EPSG:', ''));
    const red = it.assets?.red, nir = it.assets?.nir, scl = it.assets?.scl;
    if (!red?.href || !nir?.href || !scl?.href || !Number.isFinite(epsg) || !epsg || typeof p.datetime !== 'string') continue;
    const band = red['raster:bands']?.[0];
    // Images from processing baseline 04.00 on carry a -0.1 offset. Where Earth Search says it has already applied it
    // to the pixels (earthsearch:boa_offset_applied), the pixels are reflectance x 10000 and the listed offset must not
    // be applied again (Element 84 earth-search issues 66 and 71; raw red values over the demo blocks are 140 to 790).
    const baseline = Number(p['s2:processing_baseline'] ?? 0);
    const offset = p['earthsearch:boa_offset_applied'] === true ? 0 : band?.offset ?? (baseline >= 4 ? -0.1 : 0);
    out.push({ id: it.id, date: p.datetime.slice(0, 10), cloud: typeof p['eo:cloud_cover'] === 'number' ? p['eo:cloud_cover'] : null, epsg, red: red.href, nir: nir.href, scl: scl.href, scale: band?.scale ?? 0.0001, offset });
  }
  return out.sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
}

export function searchBody(bbox: [number, number, number, number], from: string, to: string, maxCloud = 60) {
  return { collections: ['sentinel-2-l2a'], bbox, datetime: `${from}T00:00:00Z/${to}T23:59:59Z`, limit: 50, query: { 'eo:cloud_cover': { lt: maxCloud } } };
}

export function bboxOf(polygons: LatLng[][]): [number, number, number, number] {
  const pts = polygons.flat();
  const lats = pts.map(p => p[0]), lngs = pts.map(p => p[1]);
  return [Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)];
}

// WGS84 UTM zones are EPSG 326xx (north) and 327xx (south).
export function toUtm(epsg: number, polygon: LatLng[]): [number, number][] {
  const zone = epsg % 100, south = Math.floor(epsg / 100) === 327;
  const def = `+proj=utm +zone=${zone}${south ? ' +south' : ''} +datum=WGS84 +units=m +no_defs`;
  return polygon.map(([lat, lng]) => proj4('EPSG:4326', def, [lng, lat]) as [number, number]);
}

export function inside([x, y]: [number, number], poly: [number, number][]): boolean {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

// A piece of one band: top-left corner in metres, pixel size, width and the values row by row.
export type Grid = { x0: number; y0: number; res: number; width: number; height: number; values: ArrayLike<number> };

const at = (g: Grid, x: number, y: number): number | null => {
  const c = Math.floor((x - g.x0) / g.res), r = Math.floor((g.y0 - y) / g.res);
  return c < 0 || r < 0 || c >= g.width || r >= g.height ? null : g.values[r * g.width + c];
};

// The pixel window (column, row, end column, end row) of a band that covers the outline, with a pixel of margin.
export function windowFor(poly: [number, number][], origin: [number, number], res: number): [number, number, number, number] {
  const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]);
  return [
    Math.max(0, Math.floor((Math.min(...xs) - origin[0]) / res) - 1),
    Math.max(0, Math.floor((origin[1] - Math.max(...ys)) / res) - 1),
    Math.ceil((Math.max(...xs) - origin[0]) / res) + 1,
    Math.ceil((origin[1] - Math.min(...ys)) / res) + 1,
  ];
}

export function blockReading(poly: [number, number][], red: Grid, nir: Grid, scl: Grid, scale: number, offset: number, scene: Pick<Scene, 'id' | 'date'>): Reading {
  let total = 0, clear = 0, sum = 0, green = 0;
  for (let r = 0; r < red.height; r++) {
    for (let c = 0; c < red.width; c++) {
      const x = red.x0 + (c + 0.5) * red.res, y = red.y0 - (r + 0.5) * red.res;
      if (!inside([x, y], poly)) continue;
      total++;
      const cls = at(scl, x, y);
      const dr = red.values[r * red.width + c], dn = at(nir, x, y);
      if (cls === null || !CLEAR_CLASSES.has(cls) || !dr || !dn) continue;
      const R = dr * scale + offset, N = dn * scale + offset;
      if (R + N <= 0) continue;
      const v = (N - R) / (N + R);
      clear++; sum += v; if (v >= GREEN_NDVI) green++;
    }
  }
  const share = total ? clear / total : 0;
  const ok = total > 0 && share >= MIN_CLEAR;
  return { scene: scene.id, date: scene.date, clear: Math.round(share * 100) / 100, ndvi: ok ? Math.round((sum / clear) * 1000) / 1000 : null, green: ok ? Math.round((green / clear) * 100) : null };
}

// Keeps each block's readings newest first, one per image, at most ten.
export function addReading(history: Reading[], r: Reading): Reading[] {
  return [r, ...history.filter(h => h.scene !== r.scene)].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10);
}

export const lastClear = (history: Reading[]) => history.filter(h => h.green !== null);
