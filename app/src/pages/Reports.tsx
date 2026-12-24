import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import Page from '@/components/Page';
import WeeklyTemplate from '@/components/WeeklyTemplate';
import { useLang } from '@/i18n';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ArrowRight } from 'lucide-react';
import { useStore } from '@/storeContext';
import { buildFridayReport } from '@/lib/analysis';
import { demoWater } from '@/lib/reportTemplates';
import { formatDay, isoDayOffset, isoToday } from '@/lib/dates';
import type { EveningUpdate, Goal } from '@/types';

export default function Reports() {
  const { t, locale } = useLang();
  const { state, dispatch } = useStore();
  const me = state.people.find(p => p.id === state.me)!;
  const canWriteEvening = me.role !== 'worker';
  const [goalText, setGoalText] = useState('');
  const [goalDue, setGoalDue] = useState(isoDayOffset(isoToday(), 7));
  const [evening, setEvening] = useState('');
  const today = isoToday();
  const weekFrom = isoDayOffset(today, -6);
  const report = buildFridayReport(state, demoWater.systems, weekFrom, today, t);
  const weekEvenings = state.eveningUpdates.filter(e => e.date >= weekFrom && e.date <= today);
  const chartConfig: ChartConfig = { percent: { label: t('Goals done (%)'), color: 'var(--chart-1)' } };

  const addGoal = () => {
    if (!goalText.trim()) return;
    const goal: Goal = { id: crypto.randomUUID(), text: goalText.trim(), ownerId: state.me, due: goalDue, done: false, source: 'manual' };
    dispatch({ type: 'goal/add', goal });
    setGoalText('');
  };

  const saveEvening = () => {
    const text = evening.trim();
    if (!text) return;
    const update: EveningUpdate = { id: crypto.randomUUID(), authorId: me.id, date: today, text };
    dispatch({ type: 'evening/add', update });
    setEvening('');
  };

  // Each line of an evening update is one proposed goal for Monday. Nothing is added until a person presses the button.
  const goalFromLine = (update: EveningUpdate, line: string) => {
    const goal: Goal = { id: crypto.randomUUID(), text: line, ownerId: update.authorId, due: isoDayOffset(today, 7), done: false, source: 'evening' };
    dispatch({ type: 'goal/add', goal });
  };

  const people = [
    { label: t('Workers'), value: t('{count} uploads', { count: state.uploads.filter(u => state.people.find(p => p.id === u.authorId)?.role === 'worker').length }), names: state.people.filter(p => p.role === 'worker') },
    { label: t('Coordinator'), value: t('{count} tasks done', { count: state.tasks.filter(task => task.date >= weekFrom && task.done).length }), names: state.people.filter(p => p.role === 'coordinator') },
    { label: t('Owner'), value: t('{done} of {total} goals', { done: state.goals.filter(g => g.done).length, total: state.goals.length }), names: state.people.filter(p => p.role === 'owner') },
  ];

  return (
    <Page title={t('Reports and goals')}>
      <Tabs defaultValue="friday">
        <TabsList className="h-11 w-full">
          <TabsTrigger value="friday" className="flex-1">{t('Friday')}</TabsTrigger>
          <TabsTrigger value="weekly" className="flex-1">{t('Weekly form')}</TabsTrigger>
          <TabsTrigger value="monday" className="flex-1">{t('Monday')}</TabsTrigger>
        </TabsList>

        <TabsContent value="friday" className="flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">
            {t('Week {from} to {to}. Built from checklists, uploads, alerts, evening updates and satellite cover. Workers report to the coordinator; the coordinator passes it on to the owner.', { from: formatDay(weekFrom, locale), to: formatDay(today, locale) })}
          </p>

          <Card>
            <CardHeader>
              <CardTitle>{t('This week so far')}</CardTitle>
              <CardAction><Button size="sm" variant="outline" onClick={() => navigator.clipboard.writeText(report)}>{t('Copy report text')}</Button></CardAction>
            </CardHeader>
            <CardContent>
              <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed">{report}</pre>
            </CardContent>
          </Card>

          {canWriteEvening && (
            <Card>
              <CardHeader>
                <CardTitle>{t('Evening update')}</CardTitle>
                <CardDescription>{t('A short update at the end of the day. Each line can become a goal for Monday.')}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <Textarea rows={3} placeholder={t('One line per item')} value={evening} onChange={e => setEvening(e.target.value)} />
                <Button variant="outline" className="w-fit" onClick={saveEvening}>{t('Save evening update')}</Button>
                {weekEvenings.map(e => (
                  <p key={e.id} className="whitespace-pre-wrap rounded-md bg-muted/50 p-3 text-sm">
                    <span className="font-medium">{formatDay(e.date, locale)} · {t(state.people.find(p => p.id === e.authorId)!.name)}</span>
                    {'\n'}{t(e.text)}
                  </p>
                ))}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>{t('Who reports to whom')}</CardTitle>
              <CardDescription>{t('Workers report to the coordinator, who reports to the owner (demo counts).')}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 md:flex-row md:items-center">
              {people.map((step, i, all) => (
                <div key={step.label} className="flex flex-1 items-center gap-3">
                  <div className="flex flex-1 flex-col gap-2 rounded-lg border p-3">
                    <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{step.label}</span>
                    <span className="font-semibold">{step.value}</span>
                    <div className="flex -space-x-2">
                      {step.names.map(p => (
                        <Avatar key={p.id} className="size-7 ring-2 ring-background">
                          <AvatarFallback className="text-xs">{t(p.name).split(' ').map(w => w[0]).join('')}</AvatarFallback>
                        </Avatar>
                      ))}
                    </div>
                  </div>
                  {i < all.length - 1 && <ArrowRight className="hidden size-4 shrink-0 text-muted-foreground md:block" />}
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="weekly" className="flex flex-col gap-4">
          <WeeklyTemplate />
        </TabsContent>

        <TabsContent value="monday" className="flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle>{t('Goals completed per week')}</CardTitle>
              <CardDescription>{t('Demo values.')}</CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer config={chartConfig} className="h-56 w-full">
                <BarChart data={state.weeklyGoalHistory.map(w => ({ ...w, week: t(w.week) }))}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="week" tickLine={false} axisLine={false} />
                  <YAxis domain={[0, 100]} tickLine={false} axisLine={false} width={32} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="percent" fill="var(--color-percent)" radius={4} />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>

          {weekEvenings.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>{t("From this week's evening updates")}</CardTitle>
                <CardDescription>{t('Press a line to add it as a goal.')}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                {weekEvenings.flatMap(e => e.text.split('\n').map(line => line.trim()).filter(Boolean).map(line => (
                  <div key={e.id + line} className="flex items-center justify-between gap-3 rounded-md border p-3 text-sm">
                    <span>{t(line)}</span>
                    <Button size="sm" variant="outline" onClick={() => goalFromLine(e, line)}>{t('Add as goal')}</Button>
                  </div>
                )))}
              </CardContent>
            </Card>
          )}

          {state.goals.map(g => (
            <Card key={g.id}>
              <CardContent className="flex items-start gap-3 py-4">
                <Checkbox checked={g.done} onCheckedChange={() => dispatch({ type: 'goal/toggle', id: g.id })} className="mt-1" />
                <div className="flex flex-1 flex-col">
                  <span className={g.done ? 'text-muted-foreground line-through' : 'font-medium'}>{t(g.text)}</span>
                  <span className="text-sm text-muted-foreground">
                    {t(state.people.find(p => p.id === g.ownerId)!.name)} · {t('due {date}', { date: formatDay(g.due, locale) })}
                  </span>
                </div>
                <Badge variant="outline">{t(g.source === 'voice' ? 'voice' : g.source === 'evening' ? 'evening' : 'manual')}</Badge>
              </CardContent>
            </Card>
          ))}

          <Card>
            <CardContent className="flex flex-col gap-4">
              <p className="font-medium">{t('Add a goal')}</p>
              <div className="flex flex-col gap-2">
                <Label htmlFor="goal-text">{t('Goal')}</Label>
                <Input id="goal-text" value={goalText} onChange={e => setGoalText(e.target.value)} />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="goal-due">{t('Due')}</Label>
                <Input id="goal-due" type="date" value={goalDue} onChange={e => setGoalDue(e.target.value || goalDue)} />
              </div>
              <Button onClick={addGoal}>{t('Add goal')}</Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </Page>
  );
}
