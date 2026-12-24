import Page from '@/components/Page';
import { useLang } from '@/i18n';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

// Outputs and intervals follow docs/swarm4/PRODUCT-OUTPUTS.md in rota-unica-rd. Test results are
// from public data or from one farm's own test; the farm values shown are invented.
const OUTPUTS = [
  {
    id: 'cover',
    title: 'Green cover per block',
    says: 'About 62% of this block was green in spring to early summer (invented). Likely range 45% to 79%.',
    interval: 'Range of ± 17 points, tested as a 90% range: it held 18 of 20 unseen blocks on one commercial farm. Typical error 8 points.',
    label: 'observation-derived result',
    notOffered: ['Ranking blocks that differ by less than about 17 points', 'Tree canopy alone', 'Nitrogen, water or tree health'],
  },
  {
    id: 'change',
    title: 'Yearly change in greenness',
    says: 'This block’s summer greenness rose by 0.10 or more since last year (invented).',
    interval: 'Found 85% of changes (80 to 90). 90% of flags were right (85 to 95), on 288 public cropland cells.',
    label: 'observation-derived result',
    notOffered: ['The cause of a change', 'Changes smaller than 0.10', 'Blocks under 3 ha'],
  },
  {
    id: 'ph',
    title: 'Soil pH, regional background',
    says: 'Regional soil pH estimate for this area (invented value).',
    interval: 'r 0.84 (0.82 to 0.85) with 1-degree blocks on 18,983 European points. With 5-degree blocks r 0.79 (0.72 to 0.84), below the 0.8 target.',
    label: 'observation-derived result, exploratory',
    notOffered: ['pH for a field, block or farm', 'Lime advice'],
  },
  {
    id: 'acid',
    title: 'Acid soil, regional background',
    says: 'Soils in this area are more likely than average to be acid, below pH 6 (invented).',
    interval: 'AUC 0.911 (0.900 to 0.921) on the same points. No comparison with a model without satellite data.',
    label: 'observation-derived result, exploratory',
    notOffered: ['A percentage chance', 'A field, block or farm result', 'Lime rate'],
  },
  {
    id: 'gpp',
    title: 'Carbon uptake over the image period',
    says: 'Carbon taken up by plants over the period of this satellite image (invented value).',
    interval: 'r 0.87 (0.84 to 0.90) on 74 flux towers; typical error 2.1 g C per m² per day. Provisional: a same-period estimate, not a forecast.',
    label: 'observation-derived result, provisional',
    notOffered: ['A forecast', 'Leaf nitrogen, water stress or irrigation advice', 'Farm-level values'],
  },
];

export default function Outputs() {
  const { t } = useLang();
  return (
    <Page title={t('Product outputs (demo)')} back>
      <Badge variant="outline">{t('Demo, invented data')}</Badge>
      <p className="text-sm text-muted-foreground">
        {t('Each value shows its range and label together. The accuracy figures describe the tests, not this farm.')}
      </p>
      {OUTPUTS.map(o => (
        <Card key={o.id}>
          <CardHeader>
            <CardTitle>{t(o.title)}</CardTitle>
            <CardDescription>{t(o.label)}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>{t(o.says)}</p>
            <p><strong>{t('Range and test')}:</strong> {t(o.interval)}</p>
            <p><strong>{t('Not offered with it')}:</strong></p>
            <ul className="list-disc pl-5">
              {o.notOffered.map(n => <li key={n}>{t(n)}</li>)}
            </ul>
          </CardContent>
        </Card>
      ))}
    </Page>
  );
}
