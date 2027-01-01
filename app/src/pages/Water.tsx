import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { Zap } from 'lucide-react';
import Page from '@/components/Page';
import { farm } from '@/farm';

const farmWater = Boolean(farm?.water);
import TestedCard from '@/components/TestedCard';
import VeggaMeters from '@/components/VeggaMeters';
import WaterGap from '@/components/WaterGap';
import WhyCard from '@/components/WhyCard';
import RainRoomCard from '@/components/RainRoomCard';
import { Badge } from '@/components/ui/badge';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { useLang } from '@/i18n';
import { formatDay } from '@/lib/dates';
import { isLowBattery, isSilent } from '@/lib/devices';
import { demoDevices, demoWater } from '@/lib/reportTemplates';
import { gapKey, gapPct, isOffPlan, isUnexplained, lastWeek, MAKE_UP_TEXT, seasonLeft, WATER_GAP_PCT, weeksOffPlan, type WaterSystem } from '@/lib/water';
import { useStore } from '@/storeContext';

// Water report: four finished weeks and the season so far, planned against applied, per irrigation system.
export default function Water() {
  const { t, locale } = useLang();
  const config: ChartConfig = { plan: { label: t('Planned'), color: '#94a3b8' }, applied: { label: t('Applied'), color: '#2a78d6' } };
  const { state } = useStore();
  const canAnswer = state.people.find(p => p.id === state.me)!.role !== 'owner';
  const off = demoWater.systems.filter(isOffPlan);

  if (!demoWater.systems.length) return (
    <Page title={t('Water and fertilizer')}>
      <p className="text-lg font-semibold">{t('No water report on this phone.')}</p>
      {state.people.find(p => p.id === state.me)?.role !== 'worker' && <RainRoomCard />}
      <Devices />
      <VeggaMeters exampleDay="" />
    </Page>
  );

  return (
    <Page farmData={farmWater} title={t('Water and fertilizer')} subtitle={t('Flow meters, data until {date}', { date: formatDay(demoWater.dataUntil, locale) })}>
      <div>
        <p className="text-2xl font-semibold tracking-tight">{t('{off} of {total} systems were off plan last week', { off: off.length, total: demoWater.systems.length })}</p>
        <p className="mt-1 text-sm text-muted-foreground">{t('Off plan means {pct}% or more away from the planned water. All figures are m³ per hectare.', { pct: WATER_GAP_PCT })}</p>
      </div>
      <RainRoomCard />
      <div className="grid gap-6 lg:grid-cols-2">
        {demoWater.systems.map(s => {
          const week = lastWeek(s);
          const left = seasonLeft(s);
          return (
            <Card key={s.id} className="min-w-0">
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
                <Reasons system={s} />
                {canAnswer && isUnexplained(s, state.gapAnswers) && <WhyCard system={s} />}
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="text-muted-foreground">{t('Season so far: {applied} of {plan} m³/ha', { applied: s.seasonApplied, plan: s.seasonPlan })}</span>
                  <span className="shrink-0 font-medium tabular-nums">{left >= 0 ? t('{left} left', { left }) : t('{over} over', { over: -left })}</span>
                </div>
                <p className="text-sm text-muted-foreground">{s.nitrogen ? t('Nitrogen so far: {applied} of {plan} kg/ha', s.nitrogen) : t('No fertilizer figures in this report.')}</p>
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
      <Devices />
      <VeggaMeters exampleDay={demoWater.dataUntil} />
      {/* rota-unica-rd research/pump-with-the-price-2026-12-28 (pass, observation-derived). */}
      <TestedCard
        icon={Zap}
        title={t('Move the pump timer to about 14:00 from April 2027')}
        about={t('For pumping into a tank or reservoir, with the new summer peak hours')}
        action={t('Before April, check the power contract and how many hours the pumps run on a hot day.')}
        tested={t('On Portuguese power prices, April to September, pumps that need 12 hours: the cheapest hours cost 33%, 42% and 48% less than all-day or night pumping (2024 to 2026). With the April 2027 peak hours, a plain timer around 14:00 saves 56%, close to the best 58%.')}
        limit={t('Only with an hourly-price contract and spare pump hours. Not for watering trees at midday, which loses more water. Taxes and fixed charges left out.')}
      />
    </Page>
  );
}

// What people said about the weeks off plan, newest first, and whether the last one is still unexplained.
function Reasons({ system }: { system: WaterSystem }) {
  const { t, locale } = useLang();
  const { state } = useStore();
  const answered = [...system.weeks].reverse().filter(w => gapKey(system, w) in state.gapAnswers);
  const inARow = weeksOffPlan(system);
  if (!answered.length && !inARow) return null;
  return (
    <div className="flex flex-col gap-1 border-l-2 border-sky-300 pl-3 text-sm">
      {inARow > 1 && <p className="font-medium">{t('Off plan {count} weeks in a row', { count: inARow })}</p>}
      {isUnexplained(system, state.gapAnswers) && <p>{t('Week from {date}: nobody has said why yet', { date: formatDay(lastWeek(system).weekStart, locale) })}</p>}
      {answered.map(w => {
        const a = state.gapAnswers[gapKey(system, w)];
        return (
          <p key={w.weekStart}>
            {t('Week from {date}: {reason}', { date: formatDay(w.weekStart, locale), reason: t(a.reason) })}
            {a.makeUp !== null && `. ${t(MAKE_UP_TEXT[`${a.makeUp}`])}`}
            <span className="text-muted-foreground"> ({t(state.people.find(p => p.id === a.authorId)!.name)})</span>
          </p>
        );
      })}
    </div>
  );
}

function Devices() {
  const { t } = useLang();
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">{t('Meters and probes')}</CardTitle>
        <CardDescription>{t('A meter that stops sends no alarm of its own, and the report looks fine without it.')}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-x-8 sm:grid-cols-2">
        {!demoDevices.length && <p className="text-sm text-muted-foreground">{t('No meters or probes added yet.')}</p>}
        {demoDevices.map(d => (
          <div key={d.id} className="flex items-center justify-between gap-3 border-b py-2.5 text-sm">
            <span><span className="font-medium">{t(d.name)}</span> <span className="text-muted-foreground">{t(d.place)}</span></span>
            {isSilent(d)
              ? <Badge variant="outline" className="border-red-300 bg-red-50 text-red-800">{t('silent for {hours} hours', { hours: d.silentHours })}</Badge>
              : isLowBattery(d)
                ? <Badge variant="outline" className="border-amber-400 bg-amber-50 text-amber-900">{t('battery {pct}%', { pct: d.batteryPct })}</Badge>
                : <span className="text-muted-foreground">✓ {t('reporting')}</span>}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
