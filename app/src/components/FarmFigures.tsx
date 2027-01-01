import { Link } from 'react-router';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useLang } from '@/i18n';
import { formatDay } from '@/lib/dates';
import { isOffPlan, lastWeek } from '@/lib/water';
import type { Farm } from '@/farm';

// The farm file's own figures on the first page, for the owner and the coordinator. A figure the file does not carry is
// left out, never shown as zero.
export default function FarmFigures({ farm }: { farm: Farm }) {
  const { t, locale } = useLang();
  const ha = Math.round(farm.orchards.reduce((sum, o) => sum + o.hectares, 0));
  const water = farm.water;
  const machines = farm.machines?.machines ?? [];
  const stock = farm.stock ?? [];
  const rows: { to: string; title: string; value: string; foot: string }[] = [
    { to: '/blocks', title: t('Orchards'), value: `${farm.orchards.length}`, foot: t('{ha} ha from their outlines', { ha }) },
  ];
  if (water?.systems.length) rows.push({ to: '/water', title: t('Water systems off plan'), value: `${water.systems.filter(s => isOffPlan(s)).length} / ${water.systems.length}`, foot: t('Week of {date}, water report', { date: formatDay(lastWeek(water.systems[0]).weekStart, locale) }) });
  if (farm.spraySheets?.length) rows.push({ to: '/spray', title: t('Spray sheets'), value: `${farm.spraySheets.length}`, foot: stock.length ? t('Store count {date}', { date: formatDay(stock[0].countedOn ?? '', locale) }) : t('No store count in the file') });
  if (machines.length) rows.push({ to: '/machines', title: t('Machines past their service reading'), value: `${machines.filter(m => m.reading >= m.nextAt).length} / ${machines.length}`, foot: t('At their last check in the service table') });
  if (farm.bloom) rows.push({ to: '/phenology', title: t('Bloom record'), value: farm.bloom.season, foot: t('{count} systems', { count: farm.bloom.blocks.length }) });
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('The farm in figures')}</CardTitle>
        <CardDescription>{t('From the farm file, built on {date}. Tap a figure to open its page.', { date: formatDay(farm.builtOn, locale) })}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map(r => (
          <Link key={r.to} to={r.to} className="flex min-h-11 flex-col rounded-lg border p-3 hover:bg-muted">
            <span className="text-sm text-muted-foreground">{r.title}</span>
            <span className="text-2xl font-semibold tabular-nums">{r.value}</span>
            <span className="text-xs text-muted-foreground">{r.foot}</span>
          </Link>
        ))}
      </CardContent>
    </Card>
  );
}
