import { CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts';
import Page from '@/components/Page';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { useStore } from '@/storeContext';
import { coverChange, currentCover, isChanging, CHANGE_THRESHOLD } from '@/lib/analysis';

export default function Satellite() {
  const { state } = useStore();
  const config: ChartConfig = Object.fromEntries(
    state.blocks.map((b, i) => [b.id, { label: b.name, color: `var(--chart-${(i % 5) + 1})` }]),
  );
  const rows = state.snapshotDates.map((date, i) => ({
    date,
    ...Object.fromEntries(state.blocks.map(b => [b.id, b.cover[i] ?? null])),
  }));

  return (
    <Page title="Satellite review" back>
      <Card>
        <CardHeader>
          <CardTitle>Green cover per block</CardTitle>
          <CardDescription>One snapshot every 5 days (demo values). Newest cloud-free image: {state.newestCloudFree}.</CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer config={config} className="h-64 w-full">
            <LineChart data={rows} margin={{ left: 4, right: 12 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="date" tickLine={false} axisLine={false} />
              <YAxis domain={[30, 80]} tickLine={false} axisLine={false} width={32} />
              <ChartTooltip content={<ChartTooltipContent />} />
              {state.blocks.map(b => (
                <Line key={b.id} dataKey={b.id} stroke={`var(--color-${b.id})`} strokeWidth={2} dot={false} connectNulls />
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
                <p className="font-medium">{b.name}</p>
                <p className="text-sm text-muted-foreground">
                  Now {currentCover(b) ?? 'n/a'}% · change {coverChange(b) ?? 'n/a'} pts · history {b.cover.join(', ') || 'none'}
                </p>
              </div>
              {isChanging(b) && <Badge variant="secondary">changing ≥{CHANGE_THRESHOLD} pts</Badge>}
            </CardContent>
          </Card>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">A change flag says where the cover moved. It does not say why.</p>
    </Page>
  );
}
