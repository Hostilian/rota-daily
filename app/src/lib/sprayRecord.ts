// The legal record of a plant protection product use, one row per product, as Implementing Regulation (EU) 2023/564
// asks for a surface treatment: product and authorisation number, date and start hour, amount per hectare,
// location, hectares treated, crop as an EPPO code and the BBCH stage. Fertilizers are not plant protection products.
import type { Product, Recipe, SprayUse } from './spray.ts';
import { isoDayOffset } from './dates.ts';

export const ALMOND_EPPO = 'PRNDU'; // Prunus dulcis, gd.eppo.int

export type RecordRow = {
  date: string;
  startTime: string;
  product: string;
  authorisation: string;
  dosePerHa: number;
  unit: string; // L/ha or kg/ha
  location: string;
  hectares: number;
  crop: string;
  bbch: string;
  missing: string[]; // fields the law asks for that are still empty
};

const round = (n: number): number => Math.round(n * 1000) / 1000;

export const isPlantProtection = (p: Product): boolean => p.plantProtection === true;

export function recordRows(use: SprayUse, recipe: Recipe, products: Product[], location: string): RecordRow[] {
  return recipe.doses
    .map(d => ({ d, p: products.find(x => x.id === d.productId)! }))
    .filter(({ p }) => isPlantProtection(p))
    .map(({ d, p }) => {
      const row = {
        date: use.date,
        startTime: use.startTime ?? '',
        product: p.name,
        authorisation: p.authNo ?? '',
        dosePerHa: round((d.per1000 * recipe.litresPerHa) / 1000),
        unit: `${p.unit}/ha`,
        location,
        hectares: recipe.hectares,
        crop: ALMOND_EPPO,
        bbch: use.bbch ?? '',
      };
      const missing = [
        !row.authorisation && 'authorisation number',
        !row.startTime && 'start hour',
        !row.bbch && 'BBCH stage',
      ].filter((m): m is string => Boolean(m));
      return { ...row, missing };
    });
}

// Machine-readable, as Article 2 asks: plain CSV with a header row, comma separated, quoted where needed.
export function recordCsv(rows: RecordRow[]): string {
  const head = ['date', 'start_time', 'product', 'authorisation_number', 'dose_per_ha', 'dose_unit', 'location', 'hectares_treated', 'crop_eppo', 'bbch'];
  const cell = (v: string | number) => (/[",\n]/.test(`${v}`) ? `"${`${v}`.replace(/"/g, '""')}"` : `${v}`);
  return [head, ...rows.map(r => [r.date, r.startTime, r.product, r.authorisation, r.dosePerHa, r.unit, r.location, r.hectares, r.crop, r.bbch])]
    .map(line => line.map(cell).join(','))
    .join('\n');
}

export type Interval = { product: string; noEntryUntil: string | null; noHarvestBefore: string | null };

// Re-entry and pre-harvest intervals come from the product label, typed by the agronomist. A missing one stays missing.
export function intervals(use: SprayUse, recipe: Recipe, products: Product[]): Interval[] {
  const start = use.startTime ? new Date(`${use.date}T${use.startTime}:00`) : null;
  return recipe.doses
    .map(d => products.find(x => x.id === d.productId)!)
    .filter(isPlantProtection)
    .map(p => ({
      product: p.name,
      noEntryUntil: p.reentryHours == null || !start ? null : new Date(start.getTime() + p.reentryHours * 3_600_000).toISOString(),
      noHarvestBefore: p.preHarvestDays == null ? null : isoDayOffset(use.date, p.preHarvestDays),
    }));
}
