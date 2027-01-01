// One spray sheet: the agronomist writes the dose once, and every tank amount is calculated from it.
// Nobody retypes a table, so one wrong cell cannot reach the tank. The demo never suggests a dose.
// plantProtection: a plant protection product, so each use needs a legal record. Label values are typed by the agronomist.
export type Product = { id: string; name: string; unit: 'L' | 'kg'; stock: number; plantProtection?: boolean; authNo?: string | null; reentryHours?: number | null; preHarvestDays?: number | null };
export type Dose = { productId: string; per1000: number }; // amount in 1000 L of mix, listed in mixing order
export type Recipe = { code: string; operation: string; place: string; date: string; hectares: number; litresPerHa: number; doses: Dose[] };
export type SprayUse = { code: string; date: string; used: Record<string, number>; startTime?: string; bbch?: string };

export const TANK_SIZES = [1000, 1500, 2000, 3000, 4000];
export const USE_GAP_PCT = 10;

const round = (n: number): number => Math.round(n * 100) / 100;

export const mixLitres = (r: Recipe): number => r.hectares * r.litresPerHa;
export const inTank = (d: Dose, litres: number): number => round((d.per1000 * litres) / 1000);
export const needed = (r: Recipe, d: Dose): number => inTank(d, mixLitres(r));

export function tanks(r: Recipe, size: number): { full: number; last: number } {
  const total = mixLitres(r);
  return { full: Math.floor(total / size), last: total % size };
}

export const isSprayed = (r: Recipe, uses: SprayUse[]): boolean => uses.some(u => u.code === r.code);

export type Shortage = { recipe: Recipe; product: Product; missing: number };

// Products that will run out, spray by spray in date order, before anyone drives to the filling station.
export function shortages(recipes: Recipe[], products: Product[], uses: SprayUse[]): Shortage[] {
  const left = new Map(products.map(p => [p.id, p.stock]));
  const planned = recipes.filter(r => !isSprayed(r, uses)).sort((a, b) => a.date.localeCompare(b.date));
  return planned.flatMap(recipe =>
    recipe.doses.flatMap(d => {
      const product = products.find(p => p.id === d.productId)!;
      const before = Math.max(left.get(d.productId)!, 0);
      const after = round(before - needed(recipe, d));
      left.set(d.productId, after);
      return after < 0 ? [{ recipe, product, missing: -after }] : [];
    }),
  );
}

export const useGapPct = (need: number, used: number): number => Math.round(((used - need) / need) * 100);
export const isUseOff = (need: number, used: number): boolean => Math.abs(useGapPct(need, used)) >= USE_GAP_PCT;

// Counting what is left in the store gives the use and corrects the stock in one step.
export function usedFromLeft(r: Recipe, products: Product[], left: Record<string, number>): Record<string, number> {
  return Object.fromEntries(r.doses.map(d => {
    const stock = products.find(p => p.id === d.productId)!.stock;
    const amount = left[d.productId];
    if (!(amount >= 0 && amount <= stock)) throw new Error(`Left in store must be between 0 and ${stock}`);
    return [d.productId, round(stock - amount)];
  }));
}
