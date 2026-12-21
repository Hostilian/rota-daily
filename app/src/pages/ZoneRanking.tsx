import Page from '@/components/Page';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useLang } from '@/i18n';
import { isStale, rankZones, STALE_DAYS, type Band } from '@/lib/ranking';
import { DEMO_ZONES, demoImageDates } from '@/lib/zonesDemo';

// DEMO · FAKE DATA. Every zone, value and date is invented for this public demo.
// Rules follow research/product/SPEC.md in rota-unica-rd.
const BAND_LABEL: Record<Band, string> = {
  lower: 'Lower than the other zones',
  middle: 'Middle',
  higher: 'Higher than the other zones',
  nodata: 'No data (cloud or missing image)',
};
const BAND_SYMBOL: Record<Band, string> = { lower: '▼', middle: '●', higher: '▲', nodata: '–' };
const BAND_NOTE: Record<Band, string> = {
  lower: 'Walk here first',
  middle: 'No action',
  higher: 'Compare with a lower zone',
  nodata: 'Check again next week',
};
const ORDER: Band[] = ['lower', 'middle', 'higher', 'nodata'];

export default function ZoneRanking() {
  const { t } = useLang();
  const dates = demoImageDates();
  const stale = isStale(dates.lastUsable, dates.today);
  const bands = rankZones(DEMO_ZONES);
  const zones = [...DEMO_ZONES].sort((a, b) => ORDER.indexOf(bands[a.id]) - ORDER.indexOf(bands[b.id]));

  return (
    <Page title={t('title.zones')} back>
      <Card className="border-dashed">
        <CardHeader>
          <CardTitle>DEMO · FAKE DATA</CardTitle>
          <CardDescription>Invented zones and invented dates. Not a real orchard. Not a result.</CardDescription>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Nitrogen ranking this week (demo)</CardTitle>
          <CardDescription>
            Satellite image used {dates.imageUsed} · last usable image {dates.lastUsable} (demo dates).
            This is a ranking within your orchard. It has not been checked against leaf samples across orchards.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {stale ? (
            <p className="text-sm">No clear image in the last {STALE_DAYS} days, so no bands are shown this week.</p>
          ) : (
            zones.map(z => {
              const band = bands[z.id];
              return (
                <div key={z.id} className="flex flex-col items-start gap-2 rounded-md border p-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-medium">{z.name}</p>
                    <p className="text-sm text-muted-foreground">{BAND_NOTE[band]}</p>
                  </div>
                  <Badge variant={band === 'lower' ? 'destructive' : band === 'nodata' ? 'outline' : 'secondary'}>
                    <span aria-hidden="true">{BAND_SYMBOL[band]} </span>
                    {BAND_LABEL[band]}
                  </Badge>
                </div>
              );
            })
          )}
          <p className="pt-1 text-sm font-medium">The ranking has been wrong before. Check the zones before you act.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>What to do next</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="list-decimal space-y-1 pl-5 text-sm">
            <li>Walk to the two or three zones in the lower band.</li>
            <li>Check the leaves there with the usual sampling method, or check irrigation and tree vigour on the ground.</li>
            <li>Compare with a zone in the higher band. If they look the same on the ground, ignore the ranking this week.</li>
            <li>Any fertiliser change is the agronomist's call. The app never gives a dose.</li>
          </ol>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Water stress</CardTitle>
          <CardDescription>
            Not shown yet. Water stress alerts come after the stress study, and the app says nothing about stress until then.
          </CardDescription>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>About this ranking</CardTitle>
          <CardDescription>
            Zones are ranked against the same orchard's other zones and split into thirds. Cloudy or missing zones show
            "no data", not "middle". The ranking does not say an orchard is short of nitrogen. In the real version this
            card lists the validation numbers with their caveats and sources. The demo shows none, because its values are invented.
          </CardDescription>
        </CardHeader>
      </Card>
    </Page>
  );
}
