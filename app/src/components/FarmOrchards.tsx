import { useMemo, useState } from 'react';
import BlockMap from '@/components/BlockMap';
import { Item, ItemContent, ItemDescription, ItemTitle } from '@/components/ui/item';
import { useLang } from '@/i18n';
import { formatDay } from '@/lib/dates';
import type { Farm, Orchard } from '@/farm';

// Private build only: the farm's own orchard outlines and block details. No satellite cover is shown until a real
// image has been processed for these outlines; an empty value says so instead of borrowing an example number.
export default function FarmOrchards({ farm }: { farm: Farm }) {
  const { t, locale } = useLang();
  const [focus, setFocus] = useState<string | null>(null);
  const total = farm.orchards.reduce((n, o) => n + o.hectares, 0);
  const shapes = useMemo(() => farm.orchards.map(o => ({ id: o.id, name: o.name, polygon: o.polygon, cover: null })), [farm]);
  const line = (label: string, value?: string) => (value ? <span>{t(label)}: {value}</span> : null);
  return (
    <>
      <section className="rounded-xl border border-emerald-300 bg-emerald-50 p-4">
        <p className="font-semibold">{t('{count} orchards, {ha} ha from their outlines', { count: farm.orchards.length, ha: Math.round(total) })}</p>
        <p className="mt-1 text-sm text-muted-foreground">{t('Farm data from {source}, built on {date}. No satellite cover yet for these outlines.', { source: farm.source, date: formatDay(farm.builtOn, locale) })}</p>
      </section>
      <BlockMap shapes={shapes} focus={focus} />
      <div className="grid gap-3 md:grid-cols-2">
        {farm.orchards.map(o => (
          <Item key={o.id} variant="outline" className={`cursor-pointer ${focus === o.id ? 'ring-2 ring-emerald-700' : ''}`} onClick={() => setFocus(o.id)}>
            <ItemContent>
              <ItemTitle className="text-base">{o.name} <span className="font-normal text-muted-foreground">{o.hectares.toLocaleString(locale, { maximumFractionDigits: 1 })} ha</span></ItemTitle>
              <ItemDescription className="flex flex-col">
                {line('Variety', o.variety)}
                {line('Planted', o.plantYear)}
                {line('Trees', o.trees)}
                {line('Irrigation', o.irrigation)}
                {!o.variety && !o.plantYear && !o.trees && !o.irrigation && <span>{t('No block details recorded yet.')}</span>}
              </ItemDescription>
              <LabLines orchard={o} />
            </ItemContent>
          </Item>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">{t('Soil is the average of the lab reports for each orchard. Leaf nitrogen is each leaf report, oldest first. Ranges differ by lab, so none are shown here.')}</p>
    </>
  );
}

// The farm's own lab results for one orchard, or a plain line when there are none.
function LabLines({ orchard: o }: { orchard: Orchard }) {
  const { t, locale } = useLang();
  const n = (x: number) => x.toLocaleString(locale, { maximumFractionDigits: 2 });
  const s = o.soil;
  const leaf = o.leafN ?? [];
  if (!s && !leaf.length) return <p className="text-sm text-muted-foreground">{t('No lab results found for this orchard.')}</p>;
  return (
    <div className="flex flex-col gap-0.5 border-t pt-2 text-sm">
      {s && (
        <p>
          <span className="text-muted-foreground">{t('Soil')}: </span>
          {[s.pH !== undefined && `pH ${n(s.pH)}`, s.OM !== undefined && t('organic matter {v}%', { v: n(s.OM) }), s.clay !== undefined && t('clay {v}%', { v: n(s.clay) }), s.sand !== undefined && t('sand {v}%', { v: n(s.sand) })].filter(Boolean).join(' · ')}
        </p>
      )}
      {leaf.length > 0 && (
        <p>
          <span className="text-muted-foreground">{t('Leaf nitrogen')}: </span>
          {leaf.map(l => `${n(l.pct)}%`).join(', ')}
          <span className="text-muted-foreground"> ({t('{count} reports, last {date}', { count: leaf.length, date: formatDay(leaf[leaf.length - 1].date, locale) })})</span>
        </p>
      )}
    </div>
  );
}
