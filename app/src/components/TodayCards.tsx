import { useState } from 'react';
import { Link } from 'react-router';
import { Bell, ChevronRight, Droplets, FileText, Mail, MessageSquare, Radio, Satellite, Target, Users } from 'lucide-react';
import { useLang } from '@/i18n';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Textarea } from '@/components/ui/textarea';
import WaterGap from '@/components/WaterGap';
import { useStore } from '@/storeContext';
import { coverChange, currentCover, isChanging } from '@/lib/analysis';
import type { CheckItem } from '@/lib/checkFirst';
import { demoNow, formatDay, isoToday } from '@/lib/dates';
import { demoWater } from '@/lib/reportTemplates';

const KIND = {
  probe: { icon: Radio, label: 'Soil probe', tone: 'bg-red-100 text-red-700' },
  water: { icon: Droplets, label: 'Water', tone: 'bg-sky-100 text-sky-700' },
  satellite: { icon: Satellite, label: 'Satellite', tone: 'bg-emerald-100 text-emerald-700' },
} as const;

// Places to look at first, each with the reading behind it. A coordinator can hand one to a worker.
export function CheckFirstCard({ items }: { items: CheckItem[] }) {
  const { t } = useLang();
  const { state, dispatch } = useStore();
  const isCoordinator = state.people.find(p => p.id === state.me)!.role === 'coordinator';
  const workers = state.people.filter(p => p.role === 'worker');

  const give = (item: CheckItem, ownerId: string) => {
    const text = `${t(item.place)}: ${t(item.reason, item.vars)}`;
    const blockId = state.blocks.find(b => b.name === item.place)?.id ?? null;
    dispatch({ type: 'task/add', task: { id: `check-${item.id}`, text, ownerId, blockId, date: isoToday(), done: false, photoIds: [] } });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('Check first today')}</CardTitle>
        <CardDescription>{t('Where a reading moved. It does not say why.')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col divide-y">
        {items.map(item => {
          const { icon: Icon, label, tone } = KIND[item.kind];
          const given = state.tasks.find(task => task.id === `check-${item.id}`);
          return (
            <div key={item.id} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0">
              <Link to={item.link} className="flex items-center gap-3">
                <span className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${tone}`}><Icon className="size-4" aria-label={t(label)} /></span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-medium">{t(item.place)}</span>
                  <span className="text-sm text-muted-foreground">{t(item.reason, item.vars)}</span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
              </Link>
              {isCoordinator && (
                <div className="flex flex-wrap items-center gap-1.5 pl-12">
                  {given ? (
                    <Badge variant="secondary">{t(given.done ? 'Done by {name}' : 'Given to {name}', { name: t(state.people.find(p => p.id === given.ownerId)!.name) })}</Badge>
                  ) : (
                    <>
                      <span className="text-sm text-muted-foreground">{t('Give to')}</span>
                      {workers.map(p => <Button key={p.id} size="sm" variant="outline" className="px-2" onClick={() => give(item, p.id)}>{t(p.name)}</Button>)}
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

export function MyTasksCard() {
  const { t } = useLang();
  const { state, dispatch } = useStore();
  const mine = state.tasks.filter(task => task.ownerId === state.me && task.date === isoToday());
  const done = mine.filter(task => task.done).length;
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('My tasks')}</CardTitle>
        <CardDescription>{t('{done} of {total} done', { done, total: mine.length })}</CardDescription>
        <CardAction><Button variant="ghost" size="sm" asChild><Link to="/checklist">{t('Add photo')}</Link></Button></CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-1">
        <Progress value={mine.length ? (done / mine.length) * 100 : 0} className="mb-2 h-2" />
        {mine.map(task => (
          <label key={task.id} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg px-2 py-1 hover:bg-muted/50">
            <Checkbox checked={task.done} onCheckedChange={() => dispatch({ type: 'task/toggle', id: task.id })} className="size-6" />
            <span className="flex flex-col">
              <span className={task.done ? 'text-muted-foreground line-through' : 'font-medium'}>{t(task.text)}</span>
              <span className="text-xs text-muted-foreground">{task.blockId ? t(state.blocks.find(b => b.id === task.blockId)!.name) : t('Whole farm')}</span>
            </span>
          </label>
        ))}
      </CardContent>
    </Card>
  );
}

export function TeamCard() {
  const { t } = useLang();
  const { state } = useStore();
  const today = isoToday();
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Users className="size-4" /> {t('Team today')}</CardTitle>
        <CardAction><Button variant="ghost" size="sm" asChild><Link to="/checklist">{t('Checklist')}</Link></Button></CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {state.people.filter(p => p.role !== 'owner').map(p => {
          const tasks = state.tasks.filter(task => task.ownerId === p.id && task.date === today);
          const done = tasks.filter(task => task.done).length;
          return (
            <div key={p.id} className="flex flex-col gap-1.5">
              <div className="flex justify-between text-sm">
                <span className="font-medium">{t(p.name)}</span>
                <span className="tabular-nums text-muted-foreground">{t('{done} of {total} done', { done, total: tasks.length })}</span>
              </div>
              <Progress value={tasks.length ? (done / tasks.length) * 100 : 0} className="h-2" />
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

export function InboxCard() {
  const { t, locale } = useLang();
  const { state, dispatch } = useStore();
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Mail className="size-4" /> {t('Messages from the team')}</CardTitle>
        <CardDescription>{t('Worker voice notes sent to the coordinator')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {state.inbox.length === 0 && <p className="text-sm text-muted-foreground">{t('No messages yet.')}</p>}
        {state.inbox.map(m => (
          <div key={m.id} className={`flex flex-col gap-2 rounded-lg border p-3 ${m.read ? '' : 'border-sky-200 bg-sky-50'}`}>
            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>{t(state.people.find(p => p.id === m.authorId)!.name)} · {new Date(m.createdAt).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}</span>
              {!m.read && <Badge variant="secondary">{t('new')}</Badge>}
            </div>
            <p className="text-sm">{t(m.text)}</p>
            {!m.read && <Button size="sm" variant="outline" className="w-fit" onClick={() => dispatch({ type: 'inbox/read', id: m.id })}>{t('Mark as read')}</Button>}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function UrgentCard() {
  const { t } = useLang();
  const { state, dispatch } = useStore();
  const [draft, setDraft] = useState('');
  const canAck = state.people.find(p => p.id === state.me)!.role !== 'worker';
  const open = state.alerts.filter(a => a.level === 'urgent' && !a.acknowledged);
  const raise = () => {
    const text = draft.trim();
    if (!text) return;
    dispatch({ type: 'alert/add', alert: { id: crypto.randomUUID(), level: 'urgent', text, authorId: state.me, createdAt: demoNow().toISOString(), acknowledged: false } });
    setDraft('');
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Bell className="size-4" /> {t('Urgent alerts')}</CardTitle>
        <CardDescription>{t('Coordinators get a pop-up until they acknowledge')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {open.length === 0 && <p className="text-sm text-muted-foreground">{t('No open urgent alerts.')}</p>}
        {open.map(a => (
          <div key={a.id} className="flex items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 p-3">
            <p className="text-sm">{t(a.text)}</p>
            {canAck && <Button size="sm" variant="outline" onClick={() => dispatch({ type: 'alert/ack', id: a.id })}>{t('Acknowledge')}</Button>}
          </div>
        ))}
        <div className="flex gap-2">
          <Input aria-label={t('Write an urgent note')} placeholder={t('Write an urgent note')} value={draft} onChange={e => setDraft(e.target.value)} />
          <Button variant="destructive" disabled={!draft.trim()} onClick={raise}>{t('Send')}</Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function GoalsCard() {
  const { t, locale } = useLang();
  const { state } = useStore();
  const done = state.goals.filter(g => g.done).length;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Target className="size-4" /> {t("This week's goals")}</CardTitle>
        <CardDescription>{t('{done} of {total} done', { done, total: state.goals.length })}</CardDescription>
        <CardAction><Button variant="ghost" size="sm" asChild><Link to="/reports">{t('Open')}</Link></Button></CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <Progress value={state.goals.length ? (done / state.goals.length) * 100 : 0} className="h-2" />
        {state.goals.slice(0, 4).map(g => (
          <div key={g.id} className="flex items-start justify-between gap-3 text-sm">
            <span className={g.done ? 'text-muted-foreground line-through' : ''}>{t(g.text)}</span>
            <span className="shrink-0 text-xs text-muted-foreground">{t('due {date}', { date: formatDay(g.due, locale) })}</span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function WaterCard() {
  const { t, locale } = useLang();
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Droplets className="size-4" /> {t('Water last week')}</CardTitle>
        <CardDescription>{t('Applied against plan, m³/ha. Data until {date}.', { date: formatDay(demoWater.dataUntil, locale) })}</CardDescription>
        <CardAction><Button variant="ghost" size="sm" asChild><Link to="/water">{t('Open')}</Link></Button></CardAction>
      </CardHeader>
      <CardContent className="flex flex-col divide-y">
        {demoWater.systems.map(s => {
          const week = s.weeks[s.weeks.length - 1];
          return (
            <div key={s.id} className="flex items-center justify-between gap-3 py-2.5 text-sm first:pt-0 last:pb-0">
              <span className="font-medium">{t(s.name)}</span>
              <span className="flex items-center gap-3">
                <span className="tabular-nums text-muted-foreground">{week.applied} / {week.plan}</span>
                <WaterGap week={week} />
              </span>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

export function CoverCard() {
  const { t } = useLang();
  const { state } = useStore();
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Satellite className="size-4" /> {t('Green cover')}</CardTitle>
        <CardDescription>{t('Green cover per block, one snapshot every 5 days')}</CardDescription>
        <CardAction><Button variant="ghost" size="sm" asChild><Link to="/satellite">{t('Open')}</Link></Button></CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {state.blocks.map(b => {
          const cover = currentCover(b);
          return (
            <div key={b.id} className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">{t(b.name)}</span>
                <span className="flex items-center gap-2 tabular-nums text-muted-foreground">
                  {isChanging(b) && <Badge variant="secondary">{coverChange(b)! > 0 ? '+' : ''}{coverChange(b)} {t('pts')}</Badge>}
                  {cover === null ? t('no snapshot') : `${cover}%`}
                </span>
              </div>
              <Progress value={cover ?? 0} className="h-2" />
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

// The newest weekly report the owner received: the lines an owner acts on.
export function LatestReportCard() {
  const { t } = useLang();
  const { state } = useStore();
  const latest = state.weeklyReports[0];
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><FileText className="size-4" /> {t('Latest weekly report')}</CardTitle>
        <CardDescription>{latest ? `${t(state.people.find(p => p.id === latest.authorId)!.name)} · ${t(latest.week)}` : t('None yet.')}</CardDescription>
        <CardAction><Button variant="ghost" size="sm" asChild><Link to="/reports">{t('Open')}</Link></Button></CardAction>
      </CardHeader>
      {latest && (
        <CardContent className="flex flex-col gap-3 text-sm">
          {(['Main concerns', 'Items needed', 'Completed'] as const).map(key => (
            <div key={key}>
              <p className="text-xs text-muted-foreground">{t(key)}</p>
              <p className="whitespace-pre-wrap">{latest.sections[key] ? t(latest.sections[key]) : '—'}</p>
            </div>
          ))}
        </CardContent>
      )}
    </Card>
  );
}

export function SuggestionsCard() {
  const { t } = useLang();
  const { state, dispatch } = useStore();
  const [text, setText] = useState('');
  const send = () => {
    if (!text.trim()) return;
    dispatch({ type: 'suggestion/add', suggestion: { id: crypto.randomUUID(), text: text.trim(), authorId: state.me, createdAt: demoNow().toISOString() } });
    setText('');
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><MessageSquare className="size-4" /> {t('Suggestions and improvements')}</CardTitle>
        <CardDescription>{t('Anyone can leave an idea for the app or the farm. In the demo it stays on this device.')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <Textarea rows={2} aria-label={t('Write a suggestion')} placeholder={t('Write a suggestion')} value={text} onChange={e => setText(e.target.value)} />
        <Button variant="outline" className="w-fit" disabled={!text.trim()} onClick={send}>{t('Send suggestion')}</Button>
        {state.suggestions.map(s => (
          <p key={s.id} className="rounded-md bg-muted/50 p-3 text-sm">
            <span className="font-medium">{t(state.people.find(p => p.id === s.authorId)!.name)}:</span> {s.text}
          </p>
        ))}
      </CardContent>
    </Card>
  );
}

