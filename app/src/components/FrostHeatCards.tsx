import { Droplets, Snowflake, Sun } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useLang } from '@/i18n';

// Alerts, watches and a reading that passed their tests in rota-unica-rd (PR 1034, 1038, 1039, 1044, 1046). A watch is a longer-lead call, not an alarm. The alert text is example data; the test figures are research results from airport weather stations.
export default function FrostHeatCards() {
  const { t } = useLang();
  const alerts = [
    {
      icon: Snowflake,
      title: t('Example alarm: frost in 3 days'),
      about: t('How the alarm looks, not today’s forecast. The live forecast is above.'),
      action: t('Check the frost fans and the water pumps before dark.'),
      tested: t('Caught 93% of damaging frosts (-2 °C or colder) three days ahead. Tested on 37 airports, 9,941 nights. 67% of alarms were at 0 °C or colder.'),
      limit: t('Airports, not orchards. Whole-degree readings.'),
    },
    {
      icon: Snowflake,
      title: t('Bloom frost alarm'),
      about: t('On in bloom season, February to mid April'),
      action: t('Warn the crew on the nights the alarm is on.'),
      tested: t('Caught 97% of damaging frosts in bloom season. Tested on 37 airports, 10,033 nights. 75% of alarms were at 0 °C or colder.'),
      limit: t('Air temperature, not flower temperature.'),
    },
    {
      icon: Sun,
      title: t('Example alarm: hot day (35 °C) in 3 days'),
      about: t('How the alarm looks, not today’s forecast. The live forecast is above.'),
      action: t('Plan the irrigation for the afternoon.'),
      tested: t('Caught 89% of hot days three days ahead, using two free forecasts. Tested on 23 airports, 8,248 days. 79% of calls were right.'),
      limit: t('Proven for Iberia only so far. It did not hold in France, Italy and Greece.'),
    },
    {
      icon: Droplets,
      title: t('Overall water stress from 3 valves'),
      about: t('From the pressure chamber readings, almonds'),
      action: t('Use it as the farm overall stress level, then walk the valves to find a blocked one.'),
      tested: t('Any 3 of the 7 valves matched the other 4 within 0.78 bar (typical error), r 0.89. Tested on 2021 farm data, 19 days.'),
      limit: t('To pick the valve to walk first it was right in 77% of 26 calls, against 43% by chance (2021, a small pass). 2022 was weaker (r 0.66, five days).'),
    },
  ];
  const watches = [
    {
      icon: Snowflake,
      title: t('Frost watch, 5 days ahead'),
      about: t('For next week, from the nearest weather station'),
      action: t('Not an alarm yet. Check the frost plan and the spare pumps.'),
      tested: t('Caught 87% of damaging frosts (-2 °C or colder) five days ahead. Tested on 22 new airports, 301 frosts. 77% of calls were at 0 °C or colder.'),
      limit: t('Two winters only. Airports, not orchards.'),
    },
    {
      icon: Sun,
      title: t('Hot day watch, 5 days ahead'),
      about: t('For later this week, from the nearest weather station'),
      action: t('Not an alarm yet. Check the labour plan for the hot day.'),
      tested: t('Caught 85% of hot days (35 °C) five days ahead. Tested on 46 airports, 3,301 hot days. 73% of calls were real.'),
      limit: t('Watch only. Airports, not orchards.'),
    },
    {
      icon: Sun,
      title: t('Hot day watch, 7 days ahead'),
      about: t('For next week, from the nearest weather station'),
      action: t('Not an alarm yet. Keep the labour plan flexible.'),
      tested: t('Caught 81% of hot days seven days ahead. Tested on 3,234 hot days. 66% of calls were real. Passed just above its rule.'),
      limit: t('Watch only. The weakest of the three lead times.'),
    },
  ];
  const card = (a: { icon: typeof Snowflake; title: string; about: string; action: string; tested: string; limit: string }) => (
    <Card key={a.title}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg"><a.icon className="size-5 text-sky-700" /> {a.title}</CardTitle>
        <CardDescription>{a.about}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="font-medium">{a.action}</p>
        <div className="rounded-lg bg-sky-50 p-4 text-sm text-sky-950">
          <h3 className="mb-1 font-semibold">{t('Tested')}</h3>
          <p>{a.tested}</p>
        </div>
        <p className="text-sm text-muted-foreground">{a.limit}</p>
      </CardContent>
    </Card>
  );
  return (
    <>
    <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {alerts.map(a => (
        <Card key={a.title}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg"><a.icon className="size-5 text-sky-700" /> {a.title}</CardTitle>
            <CardDescription>{a.about}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <p className="font-medium">{a.action}</p>
            <div className="rounded-lg bg-sky-50 p-4 text-sm text-sky-950">
              <h3 className="mb-1 font-semibold">{t('Tested')}</h3>
              <p>{a.tested}</p>
            </div>
            <p className="text-sm text-muted-foreground">{a.limit}</p>
          </CardContent>
        </Card>
      ))}
    </section>
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-semibold">{t('Watch: longer lead, not an alarm')}</h2>
      <div className="grid gap-4 md:grid-cols-3">{watches.map(card)}</div>
    </section>
    </>
  );
}
