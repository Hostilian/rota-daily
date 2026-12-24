import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import Page from '@/components/Page';
import WaterGap from '@/components/WaterGap';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { useLang } from '@/i18n';
import { formatDay } from '@/lib/dates';
import { demoWater } from '@/lib/reportTemplates';
import { gapPct, isOffPlan, lastWeek, seasonLeft, WATER_GAP_PCT } from '@/lib/water';

// Water report: four finished weeks and the season so far, planned against applied, per irrigation system.
export default function Water() {
  const { t, locale } = useLang();
  const config: ChartConfig = { plan: { label: t('Planned'), color: '#94a3b8' }, applied: { label: t('Applied'), color: '#2a78d6' } };
  const off = demoWater.systems.filter(isOffPlan);

  return (
    <Page title={t('Water')} subtitle={t('Flow meters, data until {date}', { date: formatDay(demoWater.dataUntil, locale) })}>
      <div>
        <p className="text-2xl font-semibold tracking-tight">{t('{off} of {total} systems were off plan last week', { off: off.length, total: demoWater.systems.length })}</p>
        <p className="mt-1 text-sm text-muted-foreground">{t('Off plan means {pct}% or more away from the planned water. All figures are m³ per hectare.', { pct: WATER_GAP_PCT })}</p>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {demoWater.systems.map(s => {
          const week = lastWeek(s);
          const left = seasonLeft(s);
          return (
            <Card key={s.id}>
              <CardHeader>
                <CardTitle>{t(s.name)}</CardTitle>
                <CardDescription>{t('Last week {applied} of {plan} m³/ha', { applied: week.applied, plan: week.plan })}</CardDescription>
                <CardAction><WaterGap week={week} /></CardAction>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <ChartContainer config={config} className="h-44 w-full">
                  <BarChart data={s.weeks.map(w => ({ ...w, week: formatDay(w.weekStart, locale) }))} barGap={2} margin={{ left: 0, right: 0 }}>
                    <CartesianGrid vertical={false} />
                    <XAxis dataKey="week" tickLine={false} axisLine={false} />
                    <YAxis domain={[0, 400]} ticks={[0, 200, 400]} tickLine={false} axisLine={false} width={32} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <ChartLegend itemSorter={null} content={<ChartLegendContent />} />
                    <Bar dataKey="plan" fill="var(--color-plan)" radius={[4, 4, 0, 0]} maxBarSize={22} isAnimationActive={false} />
                    <Bar dataKey="applied" fill="var(--color-applied)" radius={[4, 4, 0, 0]} maxBarSize={22} isAnimationActive={false} />
                  </BarChart>
                </ChartContainer>
                <p className="border-l-2 border-sky-300 pl-3 text-sm">{t(s.note)}</p>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="text-muted-foreground">{t('Season so far: {applied} of {plan} m³/ha', { applied: s.seasonApplied, plan: s.seasonPlan })}</span>
                  <span className="shrink-0 font-medium tabular-nums">{left >= 0 ? t('{left} left', { left }) : t('{over} over', { over: -left })}</span>
                </div>
                <details className="text-sm">
                  <summary className="cursor-pointer text-muted-foreground">{t('Show the numbers')}</summary>
                  <table className="mt-2 w-full tabular-nums">
                    <thead>
                      <tr className="border-b text-left text-muted-foreground">
                        <th className="py-1.5 font-medium">{t('Week from')}</th>
                        <th className="py-1.5 text-right font-medium">{t('Planned')}</th>
                        <th className="py-1.5 text-right font-medium">{t('Applied')}</th>
                        <th className="py-1.5 text-right font-medium">{t('Difference')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {s.weeks.map(w => (
                        <tr key={w.weekStart} className="border-b last:border-0">
                          <td className="py-1.5">{formatDay(w.weekStart, locale)}</td>
                          <td className="py-1.5 text-right">{w.plan}</td>
                          <td className="py-1.5 text-right">{w.applied}</td>
                          <td className="py-1.5 text-right">{gapPct(w) > 0 ? '+' : ''}{gapPct(w)}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </details>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </Page>
  );
}
