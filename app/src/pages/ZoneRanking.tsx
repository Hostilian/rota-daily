import Page from '@/components/Page';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

// DEMO · FAKE DATA. Every zone, value and date below is invented for this public demo.
// No farm name, coordinates or real band is used. Source for the rules: research/product/SPEC.md.
type Band = 'lower' | 'middle' | 'higher';
const DEMO_ZONES: { id: string; name: string; band: Band; note: string }[] = [
  { id: 'Z1', name: 'Demo zone A1', band: 'lower', note: 'Walk here first' },
  { id: 'Z2', name: 'Demo zone A2', band: 'lower', note: 'Walk here first' },
  { id: 'Z3', name: 'Demo zone B1', band: 'middle', note: 'No action' },
  { id: 'Z4', name: 'Demo zone B2', band: 'middle', note: 'No action' },
  { id: 'Z5', name: 'Demo zone C1', band: 'higher', note: 'Compare with a lower zone' },
  { id: 'Z6', name: 'Demo zone C2', band: 'higher', note: 'Compare with a lower zone' },
];
const BAND_LABEL: Record<Band, string> = {
  lower: 'Lower than the other zones',
  middle: 'Middle',
  higher: 'Higher than the other zones',
};
const BAND_SYMBOL: Record<Band, string> = { lower: '▼', middle: '●', higher: '▲' };

export default function ZoneRanking() {
  return (
    <Page title="Weekly zone ranking" back>
      <Card className="border-dashed">
        <CardHeader>
          <CardTitle>DEMO · FAKE DATA</CardTitle>
          <CardDescription>
            Invented zones and invented dates. Not a real orchard. Not a result.
          </CardDescription>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Demo orchard, week 52 (demo date)</CardTitle>
          <CardDescription>
            A ranking of zones within this one orchard, from lower to higher nitrogen than its other zones.
            It is not checked against leaf samples across orchards yet.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {DEMO_ZONES.map(z => (
            <div key={z.id} className="flex items-center justify-between gap-3 rounded-md border p-3">
              <div>
                <p className="font-medium">{z.name}</p>
                <p className="text-sm text-muted-foreground">{z.note}</p>
              </div>
              <Badge variant={z.band === 'lower' ? 'destructive' : 'secondary'}>
                <span aria-hidden="true">{BAND_SYMBOL[z.band]} </span>
                {BAND_LABEL[z.band]}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>About this ranking</CardTitle>
          <CardDescription>
            Demo text. Missing or cloudy weeks show "no data" instead of a band. The ranking has not been
            validated across orchards and does not say that an orchard is short of nitrogen.
          </CardDescription>
        </CardHeader>
      </Card>
    </Page>
  );
}
