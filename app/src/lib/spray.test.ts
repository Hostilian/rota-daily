import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seedState } from '../data.ts';
import { reducer } from '../reducer.ts';
import { demoRecipes } from './reportTemplates.ts';
import { inTank, isUseOff, mixLitres, needed, shortages, TANK_SIZES, tanks, usedFromLeft } from './spray.ts';

const t08 = demoRecipes.find(r => r.code === 'T-08')!;

test('every tank size gets the same strength, and the tanks add up to the job', () => {
  for (const size of TANK_SIZES) {
    const { full, last } = tanks(t08, size);
    assert.equal(full * size + last, mixLitres(t08));
    for (const d of t08.doses) {
      assert.equal(inTank(d, size) / size, d.per1000 / 1000);
      assert.ok(Math.abs(full * inTank(d, size) + inTank(d, last) - needed(t08, d)) < 0.05);
    }
  }
});

test('a product that will run out is found before the spray, and a delivery clears it', () => {
  const state = seedState();
  const short = (s: typeof state) => shortages(demoRecipes, s.products, s.sprayUses).map(x => [x.recipe.code, x.product.id, x.missing]);
  assert.deepEqual(short(state), [['T-08', 'pc', 3]]);
  assert.deepEqual(short(reducer(state, { type: 'stock/delivery', id: 'pc', amount: 10 })), []);
});

test('two sprays share one stock', () => {
  const products = [{ id: 'x', name: 'x', unit: 'L' as const, stock: 50 }];
  const spray = (code: string, date: string) => ({ ...t08, code, date, hectares: 10, litresPerHa: 1000, doses: [{ productId: 'x', per1000: 3 }] });
  assert.deepEqual(shortages([spray('b', '2027-07-02'), spray('a', '2027-07-01')], products, []).map(s => [s.recipe.code, s.missing]), [['b', 10]]);
});

test('counting what is left gives the use and corrects the stock', () => {
  const state = reducer(seedState(), { type: 'stock/delivery', id: 'pc', amount: 10 });
  const used = usedFromLeft(t08, state.products, { pc: 7, pa: 4, pb: 2 });
  assert.deepEqual(used, { pc: 15, pa: 60, pb: 108 });
  assert.equal(isUseOff(90, 108), true);
  assert.equal(isUseOff(60, 60), false);
  const after = reducer(state, { type: 'spray/finish', use: { code: 'T-08', date: '2027-06-30', used } });
  assert.deepEqual(after.products.map(p => p.stock), [4, 2, 7]);
  assert.throws(() => usedFromLeft(t08, state.products, { pc: 99, pa: 4, pb: 2 }));
});
