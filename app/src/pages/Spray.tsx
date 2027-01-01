import { useState } from 'react';
import { Download, PackageCheck, ShieldCheck, TriangleAlert } from 'lucide-react';
import FarmSprays from '@/components/FarmSprays';
import Page from '@/components/Page';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useLang } from '@/i18n';
import { demoNow, formatDay, formatTime, isoToday } from '@/lib/dates';
import { intervals, isPlantProtection, recordCsv, recordRows } from '@/lib/sprayRecord';
import { demoRecipes } from '@/lib/reportTemplates';
import { inTank, isSprayed, isUseOff, mixLitres, needed, shortages, TANK_SIZES, tanks, useGapPct, usedFromLeft, type Product, type Recipe, type SprayUse } from '@/lib/spray';
import { farm } from '@/farm';
import { useStore } from '@/storeContext';

// The spray sheet as the team prints it today, but calculated: pick the tank and read the amounts, last tank included.
export default function Spray() {
  const { t } = useLang();
  const { state } = useStore();
  const planned = demoRecipes.filter(r => !isSprayed(r, state.sprayUses));
  return (
    <Page title={t('Spray sheet and store')}>
      <p className="text-sm text-muted-foreground">{t('The agronomist writes the dose once. Every tank amount is calculated from it, so there is no table to retype and no old copy to pick up by mistake.')}</p>
      {farm && <FarmSprays farm={farm} />}
      {farm && <h2 className="font-semibold">{t('How a sheet works in the app, with example data')}</h2>}
      {planned.length === 0 && <p className="text-lg font-semibold">{t('No spray is waiting.')}</p>}
      {planned.map(r => <Sheet key={r.code} recipe={r} />)}
      <Store />
      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">{t('Finished sprays')}</h2>
        {state.sprayUses.map(u => <Finished key={u.code} use={u} />)}
      </section>
      <RecordExport />
    </Page>
  );
}

const useAmount = () => {
  const { locale } = useLang();
  return (n: number) => n.toLocaleString(locale, { maximumFractionDigits: 2 });
};

function Sheet({ recipe }: { recipe: Recipe }) {
  const { t, locale } = useLang();
  const { state } = useStore();
  const amount = useAmount();
  const [size, setSize] = useState(4000);
  const { full, last } = tanks(recipe, size);
  const product = (id: string): Product => state.products.find(p => p.id === id)!;
  const missing = shortages(demoRecipes, state.products, state.sprayUses).filter(s => s.recipe.code === recipe.code);
  return (
    <Card>
      <CardHeader>
        <CardTitle>{recipe.code} · {t(recipe.operation)}</CardTitle>
        <CardDescription>
          {t(recipe.place)} · {formatDay(recipe.date, locale)} · {recipe.hectares} ha · {t('{litres} L per hectare', { litres: amount(recipe.litresPerHa) })}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium">{t('Size of your tank, in litres')}</p>
          <Tabs value={`${size}`} onValueChange={v => setSize(Number(v))}>
            <TabsList className="h-11 w-full" aria-label={t('Size of your tank, in litres')}>
              {TANK_SIZES.map(s => <TabsTrigger key={s} value={`${s}`} className="flex-1 tabular-nums">{s}</TabsTrigger>)}
            </TabsList>
          </Tabs>
        </div>
        <p className="text-xl font-semibold tracking-tight">
          {last > 0
            ? t('{full} full tanks, then a last one of {last} L', { full, last: amount(last) })
            : t('{full} full tanks', { full })}
        </p>
        <table className="w-full tabular-nums">
          <thead>
            <tr className="border-b text-left text-sm text-muted-foreground">
              <th className="py-2 font-medium">{t('Put in, in this order')}</th>
              <th className="py-2 pl-3 text-right font-medium">{t('Full tank')}</th>
              {last > 0 && <th className="py-2 pl-3 text-right font-medium">{t('Last tank')}</th>}
            </tr>
          </thead>
          <tbody>
            {recipe.doses.map((d, i) => (
              <tr key={d.productId} className="border-b last:border-0">
                <td className="py-3 pr-2">{i + 1}. {t(product(d.productId).name)}</td>
                <td className="py-3 text-right text-lg font-semibold whitespace-nowrap">{amount(inTank(d, size))} {product(d.productId).unit}</td>
                {last > 0 && <td className="py-3 pl-3 text-right text-lg font-semibold whitespace-nowrap">{amount(inTank(d, last))} {product(d.productId).unit}</td>}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-950">{t('Never mix two products before they are in water. Rinse the empty containers well.')}</p>
        {missing.map(s => (
          <p key={s.product.id} className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-900">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" />
            {t('Not enough {product} for this job: {missing} {unit} missing.', { product: t(s.product.name), missing: amount(s.missing), unit: s.product.unit })}
          </p>
        ))}
        <p className="text-sm text-muted-foreground">{t('Whole job: {litres} L of mix. Example doses, not advice.', { litres: amount(mixLitres(recipe)) })}</p>
        {missing.length === 0 && <Finish recipe={recipe} />}
      </CardContent>
    </Card>
  );
}

// One count at the end of the job replaces three entries: the use, the stock and the difference.
function Finish({ recipe }: { recipe: Recipe }) {
  const { t } = useLang();
  const { state, dispatch } = useStore();
  const amount = useAmount();
  const [left, setLeft] = useState<Record<string, string>>({});
  const [startTime, setStartTime] = useState(() => formatTime(demoNow().toISOString(), 'en-GB'));
  const [bbch, setBbch] = useState('');
  const items = recipe.doses.map(d => state.products.find(p => p.id === d.productId)!);
  const needsRecord = items.some(isPlantProtection);
  const valid = items.every(p => left[p.id] && Number(left[p.id]) >= 0 && Number(left[p.id]) <= p.stock) && (!needsRecord || (/^\d{2}:\d{2}$/.test(startTime) && bbch.trim() !== ''));
  const finish = () => {
    const counted = Object.fromEntries(items.map(p => [p.id, Number(left[p.id])]));
    const record = needsRecord ? { startTime, bbch: bbch.trim() } : {};
    dispatch({ type: 'spray/finish', use: { code: recipe.code, date: isoToday(), used: usedFromLeft(recipe, state.products, counted), ...record } });
  };
  return (
    <section className="flex flex-col gap-3 border-t pt-4">
      <div>
        <h3 className="font-semibold">{t('Job finished? Count what is left in the store')}</h3>
        <p className="text-sm text-muted-foreground">{t('One count gives the use, the new stock and the line in the weekly report.')}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {items.map(p => (
          <div key={p.id} className="flex flex-col gap-1.5">
            <Label htmlFor={`left-${p.id}`}>{t(p.name)}</Label>
            <Input id={`left-${p.id}`} type="number" inputMode="decimal" min={0} max={p.stock} step="any" className="h-11" value={left[p.id] ?? ''} onChange={e => setLeft({ ...left, [p.id]: e.target.value })} />
            <span className="text-xs text-muted-foreground">{t('Before the job: {stock} {unit}', { stock: amount(p.stock), unit: p.unit })}</span>
          </div>
        ))}
      </div>
      {needsRecord && (
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`start-${recipe.code}`}>{t('Start hour')}</Label>
            <Input id={`start-${recipe.code}`} type="time" className="h-11" value={startTime} onChange={e => setStartTime(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`bbch-${recipe.code}`}>{t('Crop stage (BBCH)')}</Label>
            <Input id={`bbch-${recipe.code}`} inputMode="numeric" className="h-11" placeholder={t('two digits')} value={bbch} onChange={e => setBbch(e.target.value)} />
          </div>
          <p className="self-end text-xs text-muted-foreground">{t('The law asks for both in the spray record of a plant protection product.')}</p>
        </div>
      )}
      <Button className="w-fit" disabled={!valid} onClick={finish}>{t('Save and finish the spray')}</Button>
    </section>
  );
}

function Store() {
  const { t } = useLang();
  const { state } = useStore();
  const short = shortages(demoRecipes, state.products, state.sprayUses);
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('In the store')}</CardTitle>
        <CardDescription>{t('The stock goes down when a spray is finished and up when a delivery arrives.')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col divide-y">
        {state.products.map(p => <StoreRow key={p.id} product={p} short={short.some(s => s.product.id === p.id)} />)}
      </CardContent>
    </Card>
  );
}

function StoreRow({ product, short }: { product: Product; short: boolean }) {
  const { t } = useLang();
  const { dispatch } = useStore();
  const amount = useAmount();
  const [text, setText] = useState('');
  const arrive = () => {
    dispatch({ type: 'stock/delivery', id: product.id, amount: Number(text) });
    setText('');
  };
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
      <span className="flex min-w-40 flex-1 flex-col">
        <span className="font-medium">{t(product.name)}</span>
        <span className="flex items-center gap-2 text-sm tabular-nums">
          {amount(product.stock)} {product.unit}
          {short && <Badge variant="outline" className="border-red-300 text-red-800">{t('order more')}</Badge>}
        </span>
      </span>
      <span className="flex items-center gap-2">
        <Input type="number" inputMode="decimal" min={0} step="any" className="h-11 w-24" placeholder={product.unit} aria-label={t('Delivered amount of {product}', { product: t(product.name) })} value={text} onChange={e => setText(e.target.value)} />
        <Button variant="outline" className="h-11" disabled={!(Number(text) > 0)} onClick={arrive}><PackageCheck /> {t('Delivered')}</Button>
      </span>
    </div>
  );
}

function Finished({ use }: { use: SprayUse }) {
  const { t, locale } = useLang();
  const { state } = useStore();
  const amount = useAmount();
  const recipe = demoRecipes.find(r => r.code === use.code)!;
  const rows = recipe.doses.map(d => ({ product: state.products.find(p => p.id === d.productId)!, need: needed(recipe, d), used: use.used[d.productId] }));
  const off = rows.some(r => isUseOff(r.need, r.used));
  return (
    <Card>
      <CardHeader>
        <CardTitle>{recipe.code} · {t(recipe.operation)}</CardTitle>
        <CardDescription>{t(recipe.place)} · {formatDay(use.date, locale)} · {recipe.hectares} ha</CardDescription>
        <CardAction><Badge variant="outline" className={off ? 'border-amber-400 text-amber-900' : ''}>{t(off ? 'use does not match' : 'as on the sheet')}</Badge></CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <table className="w-full text-sm tabular-nums">
          <thead>
            <tr className="border-b text-left text-muted-foreground">
              <th className="py-1.5 font-medium">{t('Product')}</th>
              <th className="py-1.5 pl-3 text-right font-medium">{t('Sheet says')}</th>
              <th className="py-1.5 pl-3 text-right font-medium">{t('Used')}</th>
              <th className="py-1.5 pl-3 text-right font-medium">{t('Difference')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(r => {
              const gap = useGapPct(r.need, r.used);
              return (
                <tr key={r.product.id} className="border-b last:border-0">
                  <td className="py-2 pr-2">{t(r.product.name)}</td>
                  <td className="py-2 pl-3 text-right whitespace-nowrap">{amount(r.need)} {r.product.unit}</td>
                  <td className="py-2 pl-3 text-right whitespace-nowrap">{amount(r.used)} {r.product.unit}</td>
                  <td className={`py-2 pl-3 text-right ${isUseOff(r.need, r.used) ? 'font-semibold text-amber-900' : ''}`}>{gap > 0 ? '+' : ''}{gap}%</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {off && <p className="text-sm text-muted-foreground">{t('A difference is a question, not a verdict: another area sprayed, a spill, or a wrong count.')}</p>}
        <LegalRecord use={use} />
      </CardContent>
    </Card>
  );
}

const locationOf = (place: string, blocks: { id: string; name: string }[]): string => {
  const block = blocks.find(b => b.name === place);
  return block ? `${place} (${block.id})` : place;
};

// The record the law asks for, and the days nobody may walk in or harvest. Shown only for plant protection products.
function LegalRecord({ use }: { use: SprayUse }) {
  const { t, locale } = useLang();
  const { state } = useStore();
  const recipe = demoRecipes.find(r => r.code === use.code)!;
  const rows = recordRows(use, recipe, state.products, locationOf(recipe.place, state.blocks));
  if (rows.length === 0) return null;
  const gaps = intervals(use, recipe, state.products);
  return (
    <div className="flex flex-col gap-3 rounded-lg border p-3">
      <p className="flex items-center gap-2 font-medium"><ShieldCheck className="size-4 text-emerald-700" /> {t('Spray record')}</p>
      {rows.map(r => (
        <dl key={r.product} className="grid grid-cols-2 gap-x-3 gap-y-1 text-sm sm:grid-cols-4">
          <dt className="text-muted-foreground">{t('Product')}</dt><dd>{t(r.product)}</dd>
          <dt className="text-muted-foreground">{t('Authorisation number')}</dt><dd>{r.authorisation || '—'}</dd>
          <dt className="text-muted-foreground">{t('Date and start hour')}</dt><dd>{formatDay(r.date, locale)} {r.startTime || '—'}</dd>
          <dt className="text-muted-foreground">{t('Dose')}</dt><dd className="tabular-nums">{r.dosePerHa} {r.unit}</dd>
          <dt className="text-muted-foreground">{t('Where')}</dt><dd>{r.location}</dd>
          <dt className="text-muted-foreground">{t('Area treated')}</dt><dd className="tabular-nums">{r.hectares} ha</dd>
          <dt className="text-muted-foreground">{t('Crop (EPPO code)')}</dt><dd>{t('Almond')} ({r.crop})</dd>
          <dt className="text-muted-foreground">{t('Crop stage (BBCH)')}</dt><dd>{r.bbch || '—'}</dd>
          {r.missing.length > 0 && <dd className="col-span-full text-amber-900">{t('Still missing: {list}', { list: r.missing.map(m => t(m)).join(', ') })}</dd>}
        </dl>
      ))}
      {gaps.map(g => (
        <div key={g.product} className="flex flex-col gap-1 rounded-md bg-red-50 p-2 text-sm text-red-950">
          <p>{g.noEntryUntil ? t('No entry into {place} until {when}', { place: t(recipe.place), when: `${formatDay(g.noEntryUntil.slice(0, 10), locale)} ${formatTime(g.noEntryUntil, locale)}` }) : t('Re-entry interval not entered. Ask the agronomist before anyone goes in.')}</p>
          <p>{g.noHarvestBefore ? t('No harvest in {place} before {date}', { place: t(recipe.place), date: formatDay(g.noHarvestBefore, locale) }) : t('Pre-harvest interval not entered. Ask the agronomist before harvest.')}</p>
        </div>
      ))}
    </div>
  );
}

// All records of the year as one machine-readable file.
function RecordExport() {
  const { t } = useLang();
  const { state } = useStore();
  const rows = state.sprayUses.flatMap(u => {
    const recipe = demoRecipes.find(r => r.code === u.code)!;
    return recordRows(u, recipe, state.products, locationOf(recipe.place, state.blocks));
  });
  const download = () => {
    const url = URL.createObjectURL(new Blob([recordCsv(rows)], { type: 'text/csv' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'spray-record.csv' });
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><ShieldCheck className="size-4" /> {t('Spray record for the inspector')}</CardTitle>
        <CardDescription>{t('EU rules (Implementing Regulation 2023/564) ask for an electronic, machine-readable record of every plant protection product use. Keep it for at least three years.')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p className="text-sm">{rows.length === 0 ? t('No plant protection product used yet. Fertilizers do not go in this record.') : t('{count} lines in the record', { count: rows.length })}</p>
        <Button variant="outline" className="w-fit" disabled={rows.length === 0} onClick={download}><Download /> {t('Download as a spreadsheet (CSV)')}</Button>
      </CardContent>
    </Card>
  );
}
