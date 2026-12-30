import { Droplets, Snowflake, Sun } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useLang } from '@/i18n';

// Alerts and a reading that passed their tests in rota-unica-rd (PR 1034, 1038, 1039, 1044). The alert text is example data; the test figures are research results from airport weather stations.
export default function FrostHeatCards() {
  const { t } = useLang();
  const alerts = [
    {
      icon: Snowflake,
      title: t('Frost likely in 3 days'),
      about: t('Example alert for Thursday night, from the nearest weather station'),
      action: t('Check the frost fans and the water pumps before dark.'),
      tested: t('Caught 93% of damaging frosts (-2 °C or colder) three days ahead. Tested on 37 airports, 9,941 nights. 67% of alarms were at 0 °C or colder.'),
      limit: t('Airports, not orchards. Whole-degree readings.'),
    },
    {
      icon: Snowflake,
      title: t('Bloom frost alarm'),
      about: t('Example alert in bloom season, February to mid April'),
      action: t('Warn the crew on the nights the alarm is on.'),
      tested: t('Caught 97% of damaging frosts in bloom season. Tested on 37 airports, 10,033 nights. 75% of alarms were at 0 °C or colder.'),
      limit: t('Air temperature, not flower temperature.'),
    },
    {
      icon: Sun,
      title: t('Hot day (35 °C) in 3 days'),
      about: t('Example alert for Sunday, from the nearest weather station'),
      action: t('Plan the irrigation for the afternoon.'),
      tested: t('Caught 89% of hot days three days ahead, using two free forecasts. Tested on 23 airports, 8,248 days. 79% of calls were right.'),
      limit: t('Proven for Iberia only so far. It did not hold in France, Italy and Greece.'),
    },
    {
      icon: Droplets,
      title: t('Overall water stress from 3 valves'),
      about: t('Example reading from the farm pressure chamber, almonds'),
      action: t('Use it as the farm overall stress level, then walk the valves to find a blocked one.'),
      tested: t('Any 3 of the 7 valves matched the other 4 within 0.78 bar (typical error), r 0.89. Tested on 2021 farm data, 19 days.'),
      limit: t('Gives overall stress, not which valve is off. 2022 was weaker (r 0.66, five days).'),
    },
  ];
  return (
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
  );
}
