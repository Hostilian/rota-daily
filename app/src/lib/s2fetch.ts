// Reads the newest Sentinel-2 images for the blocks (see s2live.ts for what is worked out and why).
// geotiff.js (MIT, github.com/geotiffjs/geotiff.js) reads just the pixel windows needed, over HTTP range requests.
import { fromUrl, type GeoTIFF } from 'geotiff';
import { isoDayOffset } from './dates.ts';
import { bboxOf, blockReading, parseScenes, searchBody, STAC_SEARCH, toUtm, windowFor, type Grid, type Reading, type Scene } from './s2live.ts';
import type { LatLng } from '../types.ts';

export type Outline = { id: string; polygon: LatLng[] };

async function band(cache: Map<string, Promise<GeoTIFF>>, url: string, poly: [number, number][]): Promise<Grid> {
  if (!cache.has(url)) cache.set(url, fromUrl(url));
  const image = await (await cache.get(url)!).getImage();
  const [ox, oy] = image.getOrigin();
  const res = image.getResolution()[0];
  const win = windowFor(poly, [ox, oy], res);
  const [values] = await image.readRasters({ window: win, fillValue: 0 }) as unknown as [ArrayLike<number>];
  return { x0: ox + win[0] * res, y0: oy - win[1] * res, res, width: win[2] - win[0], height: win[3] - win[1], values };
}

// Looks back from today through the newest images until every block has one clear reading, or the images run out.
// Returns the readings found, one list per block, and the newest image looked at.
export async function readNewest(blocks: Outline[], today: string, lookBackDays = 45, maxScenes = 5): Promise<{ scenes: Scene[]; readings: Record<string, Reading[]> }> {
  const reply = await fetch(STAC_SEARCH, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(searchBody(bboxOf(blocks.map(b => b.polygon)), isoDayOffset(today, -lookBackDays), today)) });
  if (!reply.ok) throw new Error(`catalogue ${reply.status}`);
  const scenes = parseScenes(await reply.json()).slice(0, maxScenes);
  const readings: Record<string, Reading[]> = {};
  const waiting = new Set(blocks.map(b => b.id));
  const cache = new Map<string, Promise<GeoTIFF>>();
  for (const s of scenes) {
    if (!waiting.size) break;
    // All the blocks still waiting are read from this image at the same time.
    const found = await Promise.all(blocks.filter(b => waiting.has(b.id)).map(async b => {
      const poly = toUtm(s.epsg, b.polygon);
      const [red, nir, scl] = await Promise.all([band(cache, s.red, poly), band(cache, s.nir, poly), band(cache, s.scl, poly)]);
      return [b.id, blockReading(poly, red, nir, scl, s.scale, s.offset, s)] as const;
    }));
    for (const [id, r] of found) {
      (readings[id] ??= []).push(r);
      if (r.green !== null) waiting.delete(id);
    }
  }
  return { scenes, readings };
}
