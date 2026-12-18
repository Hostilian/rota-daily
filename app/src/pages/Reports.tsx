import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import Page from '@/components/Page';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useStore } from '@/storeContext';
import { buildFridayReport } from '@/lib/analysis';
import { isoDayOffset, isoToday } from '@/lib/dates';
import type { Goal } from '@/types';

const chartConfig: ChartConfig = { percent: { label: 'Goals done (%)', color: 'var(--chart-1)' } };

export default function Reports() {
  const { state, dispatch } = useStore();
  const [goalText, setGoalText] = useState('');
  const [goalDue, setGoalDue] = useState(isoDayOffset(isoToday(), 7));
  const today = isoToday();
  const weekFrom = isoDayOffset(today, -6);
  const report = buildFridayReport(state, weekFrom, today);

  const addGoal = () => {
    if (!goalText.trim()) return;
    const goal: Goal = { id: crypto.randomUUID(), text: goalText.trim(), ownerId: state.me, due: goalDue, done: false, source: 'manual' };
    dispatch({ type: 'goal/add', goal });
    setGoalText('');
  };

  return (
    <Page title="Reports and goals">
      <Tabs defaultValue="friday">
        <TabsList className="w-full">
          <TabsTrigger value="friday" className="flex-1">Friday report</TabsTrigger>
          <TabsTrigger value="monday" className="flex-1">Monday goals</TabsTrigger>
        </TabsList>

        <TabsContent value="friday" className="flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">
            Week {weekFrom} to {today}. Built from checklists, uploads, alerts and satellite cover. Workers report to the coordinator; the coordinator passes it on to the owner.
          </p>
          <Card>
            <CardContent>
              <pre className="whitespace-pre-wrap text-sm">{report}</pre>
            </CardContent>
          </Card>
          <Button onClick={() => navigator.clipboard.writeText(report)}>Copy report text</Button>
        </TabsContent>

        <TabsContent value="monday" className="flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Goals completed per week</CardTitle>
              <CardDescription>Demo values.</CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer config={chartConfig} className="h-56 w-full">
                <BarChart data={state.weeklyGoalHistory}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="week" tickLine={false} axisLine={false} />
                  <YAxis domain={[0, 100]} tickLine={false} axisLine={false} width={32} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="percent" fill="var(--color-percent)" radius={4} />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>

          {state.goals.map(g => (
            <Card key={g.id}>
              <CardContent className="flex items-start gap-3 py-4">
                <Checkbox checked={g.done} onCheckedChange={() => dispatch({ type: 'goal/toggle', id: g.id })} className="mt-1" />
                <div className="flex flex-1 flex-col">
                  <span className={g.done ? 'text-muted-foreground line-through' : 'font-medium'}>{g.text}</span>
                  <span className="text-sm text-muted-foreground">
                    {state.people.find(p => p.id === g.ownerId)?.name} · due {g.due}
                  </span>
                </div>
                <Badge variant="outline">{g.source === 'voice' ? 'voice' : 'manual'}</Badge>
              </CardContent>
            </Card>
          ))}

          <Card>
            <CardContent className="flex flex-col gap-4">
              <p className="font-medium">Add a goal (demo)</p>
              <div className="flex flex-col gap-2">
                <Label htmlFor="goal-text">Goal</Label>
                <Input id="goal-text" value={goalText} onChange={e => setGoalText(e.target.value)} />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="goal-due">Due</Label>
                <Input id="goal-due" type="date" value={goalDue} onChange={e => setGoalDue(e.target.value || goalDue)} />
              </div>
              <Button onClick={addGoal}>Add goal</Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </Page>
  );
}
