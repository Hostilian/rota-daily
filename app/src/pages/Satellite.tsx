import { CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts';

// Distinct colours per block; the theme's chart blues are too close to tell apart.
const BLOCK_COLOURS = ['#2e7d32', '#1565c0', '#ef6c00', '#8e24aa'];
import Page from '@/components/Page';
import { useLang } from '@/i18n';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { formatDay } from '@/lib/dates';
import { useStore } from '@/storeContext';
import { coverChange, currentCover, isChanging, CHANGE_THRESHOLD } from '@/lib/analysis';

export default function Satellite() {
  const { t, locale } = useLang();
  const { state } = useStore();
  const config: ChartConfig = Object.fromEntries(
    state.blocks.map((b, i) => [b.id, { label: t(b.name), color: BLOCK_COLOURS[i % BLOCK_COLOURS.length] }]),
  );
  const rows = state.snapshotDates.map((date, i) => ({
    date: formatDay(date, locale),
    ...Object.fromEntries(state.blocks.map(b => [b.id, b.cover[i] ?? null])),
  }));

  return (
    <Page title={t('Satellite review')} back>
      <Card>
        <CardHeader>
          <CardTitle>{t('Green cover per block')}</CardTitle>
          <CardDescription>{t('One snapshot every 5 days (demo values). Newest cloud-free image: {date}.', { date: formatDay(state.newestCloudFree, locale) })}</CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer config={config} className="h-64 w-full">
            <LineChart data={rows} margin={{ left: 4, right: 12 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="date" tickLine={false} axisLine={false} />
              <YAxis domain={[30, 80]} tickLine={false} axisLine={false} width={32} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <ChartLegend content={<ChartLegendContent />} />
              {state.blocks.map(b => (
                <Line key={b.id} dataKey={b.id} stroke={BLOCK_COLOURS[state.blocks.indexOf(b) % BLOCK_COLOURS.length]} strokeWidth={2} dot={false} connectNulls />
              ))}
            </LineChart>
          </ChartContainer>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-2">
        {state.blocks.map(b => (
          <Card key={b.id}>
            <CardContent className="flex items-center justify-between gap-3 py-4">
              <div>
                <p className="font-medium">{t(b.name)}</p>
                <p className="text-sm text-muted-foreground">
                  {t('Now {now}% · change {change} pts · history {history}', { now: currentCover(b) ?? t('n/a'), change: coverChange(b) ?? t('n/a'), history: b.cover.join(', ') || t('none') })}
                </p>
              </div>
              {isChanging(b) && <Badge variant="secondary">{t('changing ≥{pts} pts', { pts: CHANGE_THRESHOLD })}</Badge>}
            </CardContent>
          </Card>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">{t('A change flag says where the cover moved. It does not say why.')}</p>
    </Page>
  );
}
