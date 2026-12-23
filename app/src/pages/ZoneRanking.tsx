import Page from '@/components/Page';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useLang } from '@/i18n';
import { isStale, rankZones, STALE_DAYS, type Band } from '@/lib/ranking';
import { DEMO_ZONES, demoImageDates } from '@/lib/zonesDemo';

// DEMO · FAKE DATA. Every zone, value and date is invented for this public demo.
// Rules follow research/product/SPEC.md in rota-unica-rd.
const BAND_SYMBOL: Record<Band, string> = { lower: '▼', middle: '●', higher: '▲', nodata: '–' };
const ORDER: Band[] = ['lower', 'middle', 'higher', 'nodata'];

const BAND_LABEL: Record<Band, string> = {
  lower: 'Lower than the other zones',
  middle: 'Middle',
  higher: 'Higher than the other zones',
  nodata: 'No data (cloud or missing image)',
};
const BAND_NOTE: Record<Band, string> = {
  lower: 'Walk here first',
  middle: 'No action',
  higher: 'Compare with a lower zone',
  nodata: 'Check again next week',
};

export default function ZoneRanking() {
  const { t } = useLang();
  const dates = demoImageDates();
  const stale = isStale(dates.lastUsable, dates.today);
  const bands = rankZones(DEMO_ZONES);
  const zones = [...DEMO_ZONES].sort((a, b) => ORDER.indexOf(bands[a.id]) - ORDER.indexOf(bands[b.id]));

  return (
    <Page title={t('Weekly zone ranking')} back>
      <Card className="border-dashed">
        <CardHeader>
          <CardTitle>{t('DEMO · FAKE DATA')}</CardTitle>
          <CardDescription>{t('Invented zones and invented dates. Not a real orchard. Not a result.')}</CardDescription>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('Nitrogen ranking this week (demo)')}</CardTitle>
          <CardDescription>
            {t('Satellite image used {used} · last usable image {last} (demo dates).', { used: dates.imageUsed, last: dates.lastUsable })}
            {' '}{t('This is a ranking within your orchard. It has not been checked against leaf samples across orchards.')}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {stale ? (
            <p className="text-sm">{t('No clear image in the last {days} days, so no bands are shown this week.', { days: STALE_DAYS })}</p>
          ) : (
            zones.map(z => {
              const band = bands[z.id];
              return (
                <div key={z.id} className="flex flex-col items-start gap-2 rounded-md border p-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-medium">{t(z.name)}</p>
                    <p className="text-sm text-muted-foreground">{t(BAND_NOTE[band])}</p>
                  </div>
                  <Badge variant={band === 'lower' ? 'destructive' : band === 'nodata' ? 'outline' : 'secondary'}>
                    <span aria-hidden="true">{BAND_SYMBOL[band]} </span>
                    {t(BAND_LABEL[band])}
                  </Badge>
                </div>
              );
            })
          )}
          <p className="pt-1 text-sm font-medium">{t('The ranking has been wrong before. Check the zones before you act.')}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('What to do next')}</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="list-decimal space-y-1 pl-5 text-sm">
            <li>{t('Walk to the two or three zones in the lower band.')}</li>
            <li>{t('Check the leaves there with the usual sampling method, or check irrigation and tree vigour on the ground.')}</li>
            <li>{t('Compare with a zone in the higher band. If they look the same on the ground, ignore the ranking this week.')}</li>
            <li>{t("Any fertiliser change is the agronomist's call. The app never gives a dose.")}</li>
          </ol>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('Water stress')}</CardTitle>
          <CardDescription>
            {t('Not shown yet. Water stress alerts come after the stress study, and the app says nothing about stress until then.')}
          </CardDescription>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('About this ranking')}</CardTitle>
          <CardDescription>
            {t('Zones are ranked against the same orchard\'s other zones and split into thirds. Cloudy or missing zones show "no data", not "middle". The ranking does not say an orchard is short of nitrogen. In the real version this card lists the validation numbers with their caveats and sources. The demo shows none, because its values are invented.')}
          </CardDescription>
        </CardHeader>
      </Card>
    </Page>
  );
}
