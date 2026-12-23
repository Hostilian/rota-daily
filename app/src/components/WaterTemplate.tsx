import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useLang } from '@/i18n';
import { demoWater } from '@/lib/reportTemplates';

// Water report: planned against applied water per system, from flow meter data (demo values).
export default function WaterTemplate() {
  const { t } = useLang();
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('Water report (demo)')}</CardTitle>
        <CardDescription>
          {t(demoWater.source)} · {t('data until {date}', { date: t(demoWater.dataUntil) })} · {t('report {date}', { date: t(demoWater.reportDate) })}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-muted-foreground">
              <th className="py-2 pr-3 font-medium">{t('System')}</th>
              <th className="py-2 pr-3 font-medium">{t('Planned (m3/ha)')}</th>
              <th className="py-2 pr-3 font-medium">{t('Applied (m3/ha)')}</th>
              <th className="py-2 font-medium">{t('Difference')}</th>
            </tr>
          </thead>
          <tbody>
            {demoWater.systems.map(s => {
              const diff = s.applied - s.plan;
              return (
                <tr key={s.system} className="border-b last:border-0">
                  <td className="py-2 pr-3">{t(s.system)}</td>
                  <td className="py-2 pr-3">{s.plan}</td>
                  <td className="py-2 pr-3">{s.applied}</td>
                  <td className="py-2"><Badge variant="outline">{diff > 0 ? '+' : ''}{diff}</Badge></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="text-sm text-muted-foreground">{t('Note from the report author: {note}', { note: t(demoWater.note) })}</p>
      </CardContent>
    </Card>
  );
}
