import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useLang } from '@/i18n';
import { formatDay } from '@/lib/dates';
import type { Farm } from '@/farm';

// The farm's own service table, as the file gives it. The readings are from the last check written there, not today's,
// so the page says when each was read and never works out a reading for today.
export default function FarmMachines({ farm }: { farm: Farm }) {
  const { t, locale } = useLang();
  const list = farm.machines?.machines ?? [];
  if (!list.length) return null;
  const groups = [...new Set(list.map(m => m.group))];
  const number = (n: number) => n.toLocaleString(locale);
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('Service table from the farm’s files')}</CardTitle>
        <CardDescription>{t('From {file}. Each reading is from the last check written there, so read the machine itself before booking.', { file: farm.machines!.file })}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {groups.map(g => (
          <section key={g} className="flex flex-col divide-y">
            <h3 className="pb-2 text-sm font-semibold">{g}</h3>
            {list.filter(m => m.group === g).map((m, i) => {
              const due = m.reading >= m.nextAt;
              return (
                <div key={`${m.code}-${i}`} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-2.5 text-sm">
                  <span><span className="font-medium">{m.name}</span> {m.code && <span className="text-muted-foreground">{m.code}</span>}</span>
                  <span className="flex items-center gap-2">
                    <span className="tabular-nums">{t('{reading} {unit}, service at {next}', { reading: number(m.reading), unit: m.unit, next: number(m.nextAt) })}</span>
                    {due && <Badge variant="outline" className="border-red-300 bg-red-50 text-red-800">{t('was due')}</Badge>}
                  </span>
                  <span className="w-full text-xs text-muted-foreground">
                    {m.readOn ? t('Read on {date}', { date: formatDay(m.readOn, locale) }) : t('No date for this reading')}
                    {m.lastServiceOn && ` · ${t('last service {date}', { date: formatDay(m.lastServiceOn, locale) })}`}
                  </span>
                </div>
              );
            })}
          </section>
        ))}
      </CardContent>
    </Card>
  );
}
