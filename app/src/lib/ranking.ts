// Weekly within-orchard zone ranking, following research/product/SPEC.md in rota-unica-rd.
// Zones are ranked against the same orchard's other zones this week and split into thirds.
// A zone with no usable value is "nodata", never "middle".

export type Band = 'lower' | 'middle' | 'higher' | 'nodata';

// No bands are shown when the last usable image is older than this.
export const STALE_DAYS = 14;

export function rankZones(zones: readonly { id: string; value: number | null }[]): Record<string, Band> {
  const bands: Record<string, Band> = {};
  const usable = zones.filter((z): z is { id: string; value: number } => z.value !== null);
  const sorted = [...usable].sort((a, b) => a.value - b.value);
  const n = sorted.length;
  sorted.forEach((z, i) => {
    bands[z.id] = i < n / 3 ? 'lower' : i >= (2 * n) / 3 ? 'higher' : 'middle';
  });
  for (const z of zones) if (z.value === null) bands[z.id] = 'nodata';
  return bands;
}

export function daysBetween(fromIso: string, toIso: string): number {
  return Math.round((Date.parse(toIso) - Date.parse(fromIso)) / 86_400_000);
}

export function isStale(lastUsableIso: string, todayIso: string): boolean {
  return daysBetween(lastUsableIso, todayIso) > STALE_DAYS;
}
