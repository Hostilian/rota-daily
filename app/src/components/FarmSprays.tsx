import { Badge } from '@/components/ui/badge';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useLang } from '@/i18n';
import { formatDay } from '@/lib/dates';
import type { Farm, SpraySheet, StockCount } from '@/farm';

// Private build only: the farm's own spray sheets and the last stock count of each store, as the files give them.
// The sheets give no hectares, so nothing here works out a total or a shortage; those stay on the example below.
const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\((l|kg)\)/g, '').trim();
// The first two real words of a name ("Acido Citrico - 25 Kg" -> acido, citrico); pack sizes and "de" are left out.
const words = (s: string) => plain(s).split(/[^a-z]+/).filter(w => w.length >= 3 && !/^(de|do|da)$/.test(w)).slice(0, 2);
const sameProduct = (a: string, b: string) => {
  const [x, y] = [words(a), words(b)];
  const n = Math.min(x.length, y.length);
  return n > 0 && x.slice(0, n).join(' ') === y.slice(0, n).join(' ');
};

function inStock(name: string, stock: StockCount[]) {
  return stock.flatMap(c => c.items.filter(i => sameProduct(i.name, name)).map(i => ({ store: c.store, ...i })));
}

const order = (code: string) => code.replace(/\d+/g, d => d.padStart(4, '0'));

export default function FarmSprays({ farm }: { farm: Farm }) {
  const { t, locale } = useLang();
  const sheets = [...(farm.spraySheets ?? [])].sort((a, b) => order(b.code).localeCompare(order(a.code)));
  const stock = farm.stock ?? [];
  if (!sheets.length && !stock.length) return null;
  const latest = sheets.slice(0, 4);
  const earlier = sheets.slice(4);
  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="font-semibold">{t('Your spray sheets, 2026')}</h2>
        <Badge variant="outline" className="border-emerald-400 bg-emerald-50 text-emerald-800">{t('Farm data, private')}</Badge>
      </div>
      <p className="text-sm text-muted-foreground">
        {t('{count} sheets from the treatments folder, newest first, with each product next to the last stock count. The sheets give no hectares, so totals and shortages are not worked out here.', { count: sheets.length })}
      </p>
      {latest.map(s => <SheetCard key={s.file} sheet={s} stock={stock} />)}
      {earlier.length > 0 && (
        <details className="rounded-xl border p-4">
          <summary className="cursor-pointer text-sm font-medium">{t('Earlier sheets ({count})', { count: earlier.length })}</summary>
          <div className="mt-3 flex flex-col gap-3">{earlier.map(s => <SheetCard key={s.file} sheet={s} stock={stock} />)}</div>
        </details>
      )}
      {stock.length > 0 && (
        <details className="rounded-xl border p-4">
          <summary className="cursor-pointer text-sm font-medium">
            {t('Store count: {list}', { list: stock.map(c => `${c.store} ${c.countedOn ? formatDay(c.countedOn, locale) : '?'} (${c.items.length})`).join(', ') })}
          </summary>
          <div className="mt-3 grid gap-x-8 sm:grid-cols-2">
            {stock.map(c => (
              <div key={c.store}>
                <p className="py-1.5 text-sm font-medium">{c.store}</p>
                {c.items.map(i => (
                  <div key={i.name} className="flex justify-between gap-3 border-b py-1 text-sm">
                    <span>{i.name}</span>
                    <span className="shrink-0 tabular-nums">{i.qty.toLocaleString(locale)} {i.unit}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </details>
      )}
    </section>
  );
}

function SheetCard({ sheet: s, stock }: { sheet: SpraySheet; stock: StockCount[] }) {
  const { t, locale } = useLang();
  const n = (x: number) => x.toLocaleString(locale, { maximumFractionDigits: 3 });
  return (
    <Card>
      <CardHeader>
        <CardTitle>{s.code} · {s.operation || t('No operation name on the sheet')}</CardTitle>
        <CardDescription>
          {[s.systems.join(', '), s.month && new Date(`${s.month}-01T00:00:00Z`).toLocaleDateString(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }), s.litresPerHa && t('{litres} L per hectare', { litres: n(s.litresPerHa) })].filter(Boolean).join(' · ')}
        </CardDescription>
        <CardAction><span className="text-xs text-muted-foreground">{s.file}</span></CardAction>
      </CardHeader>
      <CardContent>
        <table className="w-full text-sm tabular-nums">
          <thead>
            <tr className="border-b text-left text-muted-foreground">
              <th className="py-1.5 font-medium">{t('Product, in mixing order')}</th>
              <th className="py-1.5 text-right font-medium">{t('Per hectare')}</th>
              <th className="py-1.5 text-right font-medium">{t('In 1000 L')}</th>
              <th className="py-1.5 text-right font-medium">{t('In store')}</th>
            </tr>
          </thead>
          <tbody>
            {s.products.map(p => {
              const have = inStock(p.name, stock);
              return (
                <tr key={p.name} className="border-b last:border-0 align-top">
                  <td className="py-1.5">{p.name}</td>
                  <td className="py-1.5 text-right">{p.perHa !== null ? n(p.perHa) : '—'}</td>
                  <td className="py-1.5 text-right">{p.per1000 !== null ? n(p.per1000) : p.note ?? t('not given')}</td>
                  <td className="py-1.5 text-right">
                    {have.length ? have.map(h => <div key={h.store + h.name} className={h.qty <= 0 ? 'font-medium text-red-700' : undefined}>{h.store}: {n(h.qty)} {h.unit}</div>) : <span className="text-muted-foreground">{t('not in the count')}</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}
