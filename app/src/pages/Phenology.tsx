import Page from '@/components/Page';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useLang } from '@/i18n';
import { demoPhenology, phenologyStages } from '@/lib/reportTemplates';

// Weekly phenology table: one row per block and variety, as in the weekly phenology report.
export default function Phenology() {
  const { t } = useLang();
  return (
    <Page title={t('Phenology')}>
      <Card>
        <CardHeader>
          <CardTitle>{t('Stage by block (demo)')}</CardTitle>
          <CardDescription>
            {t('Stages use the team scale {first} to {last}. Values are invented.', { first: phenologyStages[0], last: phenologyStages[phenologyStages.length - 1] })}
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-muted-foreground">
                <th className="py-2 pr-3 font-medium">{t('Block')}</th>
                <th className="py-2 pr-3 font-medium">{t('Variety')}</th>
                <th className="py-2 pr-3 font-medium">{t('Most behind')}</th>
                <th className="py-2 pr-3 font-medium">{t('Most advanced')}</th>
                <th className="py-2 pr-3 font-medium">{t('Predominant')}</th>
                <th className="py-2 font-medium">{t('Flowers')}</th>
              </tr>
            </thead>
            <tbody>
              {demoPhenology.map(row => (
                <tr key={row.system + row.variety} className="border-b last:border-0">
                  <td className="py-2 pr-3">{t(row.system)}</td>
                  <td className="py-2 pr-3">{t(row.variety)}</td>
                  <td className="py-2 pr-3">{row.mostBehind}</td>
                  <td className="py-2 pr-3">{row.mostAdvanced}</td>
                  <td className="py-2 pr-3 font-semibold">{row.predominant}</td>
                  <td className="py-2">{row.flowerPct === null ? t('not recorded') : `${row.flowerPct}%`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </Page>
  );
}
