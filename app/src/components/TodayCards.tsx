import { useState } from 'react';
import { Link } from 'react-router';
import { Bell, Camera, ChevronRight, Clock, Droplets, FileText, FlaskConical, Hourglass, Mail, Moon, Radio, Satellite, SprayCan, Sprout, Target, Users, Wrench } from 'lucide-react';
import { useLang } from '@/i18n';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Textarea } from '@/components/ui/textarea';
import PhotoThumb from '@/components/PhotoThumb';
import ComingUp from '@/components/ComingUp';
import WaterGap from '@/components/WaterGap';
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from '@/components/ui/item';
import { useStore } from '@/storeContext';
import { coverChange, currentCover, isChanging } from '@/lib/analysis';
import { KIND_LABEL } from '@/lib/spokenKinds';
import type { CheckItem } from '@/lib/checkFirst';
import { demoNow, formatDay, formatTime, isoToday } from '@/lib/dates';
import { leftFromEarlier } from '@/lib/days';
import { demoRecipes, demoWater } from '@/lib/reportTemplates';
import { isSprayed } from '@/lib/spray';
import { gapKey, lastWeek } from '@/lib/water';
import { lineText, taskLine } from '@/lib/weeklyReport';
import { isOpen } from '@/lib/works';
import { savePhoto } from '@/photos';
import type { Work } from '@/lib/works';
import type { ReportLine } from '@/types';

const KIND = {
  device: { icon: Radio, label: 'Meter or probe', tone: 'bg-red-100 text-red-700' },
  stock: { icon: SprayCan, label: 'Spray', tone: 'bg-violet-100 text-violet-700' },
  repair: { icon: Wrench, label: 'Machine or repair', tone: 'bg-orange-100 text-orange-800' },
  stage: { icon: Sprout, label: 'Stage of the crop', tone: 'bg-lime-100 text-lime-800' },
  water: { icon: Droplets, label: 'Water', tone: 'bg-sky-100 text-sky-700' },
  sample: { icon: FlaskConical, label: 'Sample', tone: 'bg-amber-100 text-amber-800' },
  satellite: { icon: Satellite, label: 'Satellite', tone: 'bg-emerald-100 text-emerald-700' },
} as const;

const CHECK_FIRST_SHOWN = 6;

// Places to look at first, each with the reading behind it. A coordinator can hand one to a worker.
export function CheckFirstCard({ items }: { items: CheckItem[] }) {
  const { t } = useLang();
  const { state, dispatch } = useStore();
  const isCoordinator = state.people.find(p => p.id === state.me)!.role === 'coordinator';
  const workers = state.people.filter(p => p.role === 'worker');
  const [all, setAll] = useState(false);

  const personName = (id: string) => t(state.people.find(p => p.id === id)!.name);

  const give = (item: CheckItem, ownerId: string) => {
    const blockId = state.blocks.find(b => b.name === item.place)?.id ?? null;
    dispatch({ type: 'task/add', task: { id: `check-${item.id}`, text: '{block}: {what}', vars: { block: item.place, what: { key: item.reason, vars: item.vars } }, ownerId, blockId, date: isoToday(), done: false, photoIds: [] } });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('Check first today')}</CardTitle>
        <CardDescription>{t('Where a reading moved. It does not say why.')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col divide-y">
        {(all ? items : items.slice(0, CHECK_FIRST_SHOWN)).map(item => {
          const { icon: Icon, label, tone } = KIND[item.kind];
          const given = state.tasks.find(task => task.id === `check-${item.id}`);
          const system = demoWater.systems.find(sys => sys.id === item.systemId);
          const askKey = system && gapKey(system, lastWeek(system));
          const askedId = askKey && state.gapAsked[askKey];
          return (
            <div key={item.id} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0">
              <Link to={item.link} className="flex items-center gap-3">
                <span className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${tone}`}><Icon className="size-4" aria-label={t(label)} /></span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-medium">{t(item.place)}</span>
                  <span className="text-sm text-muted-foreground">{lineText({ key: item.reason, vars: item.vars }, t)}</span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
              </Link>
              {isCoordinator && (
                <div className="flex flex-wrap items-center gap-1.5 pl-12">
                  {askKey ? (
                    askedId ? (
                      <Badge variant="secondary">{t('Asked {name} why', { name: personName(askedId) })}</Badge>
                    ) : (
                      <>
                        <span className="text-sm text-muted-foreground">{t('Ask why')}</span>
                        {workers.map(p => <Button key={p.id} size="sm" variant="outline" className="px-2" onClick={() => dispatch({ type: 'gap/ask', key: askKey, personId: p.id })}>{t(p.name)}</Button>)}
                      </>
                    )
                  ) : given ? (
                    <Badge variant="secondary">{t(given.done ? 'Done by {name}' : 'Given to {name}', { name: personName(given.ownerId) })}</Badge>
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
        {!all && items.length > CHECK_FIRST_SHOWN && <Button variant="ghost" className="mt-1" onClick={() => setAll(true)}>{t('Show {count} more', { count: items.length - CHECK_FIRST_SHOWN })}</Button>}
      </CardContent>
    </Card>
  );
}

// Today's spray, one tap from the amounts for the tank.
export function SprayTodayCard() {
  const { t } = useLang();
  const { state } = useStore();
  const todays = demoRecipes.filter(r => r.date === isoToday() && !isSprayed(r, state.sprayUses));
  return todays.map(r => (
    <Link key={r.code} to="/spray" className="flex items-center gap-3 rounded-xl border border-violet-200 bg-violet-50 p-4">
      <SprayCan className="size-5 shrink-0 text-violet-700" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-semibold">{t('Today’s spray sheet: {code}', { code: r.code })}</span>
        <span className="text-sm text-muted-foreground">{t(r.operation)}, {t(r.place)}, {r.hectares} ha</span>
      </span>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
    </Link>
  ));
}

export function MyTasksCard() {
  const { t, locale } = useLang();
  const { state, dispatch } = useStore();
  const [dropping, setDropping] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const drop = (id: string) => {
    dispatch({ type: 'task/drop', id, reason, date: isoToday(), by: state.me });
    setDropping(null);
    setReason('');
  };
  const today = isoToday();
  const earlier = leftFromEarlier(state.tasks, state.me, today);
  const mine = state.tasks.filter(task => task.ownerId === state.me && task.date === today);
  const done = mine.filter(task => task.done).length;
  const attach = async (taskId: string, file: File | undefined) => {
    if (!file) return;
    const photoId = crypto.randomUUID();
    await savePhoto(photoId, file);
    dispatch({ type: 'task/photo', id: taskId, photoId });
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('My tasks')}</CardTitle>
        <CardDescription>{t('{done} of {total} done', { done, total: mine.length })}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-1">
        {earlier.length > 0 && (
          <div className="mb-3 flex flex-col gap-1 rounded-lg border border-amber-300 bg-amber-50 p-3">
            <p className="text-sm font-medium text-amber-950">{t('Left from earlier days: {count}', { count: earlier.length })}</p>
            {earlier.map(task => (
              <div key={task.id} className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <label className="flex min-h-12 flex-1 cursor-pointer items-center gap-3 rounded-lg py-1">
                    <Checkbox checked={task.done} onCheckedChange={() => dispatch({ type: 'task/toggle', id: task.id })} className="size-6 bg-background" />
                    <span className="flex flex-col">
                      <span className="font-medium">{lineText(taskLine(task), t)}</span>
                      <span className="text-xs text-amber-900">{task.blockId ? t(state.blocks.find(b => b.id === task.blockId)!.name) : t('Whole farm')} · {t('given for {date}', { date: formatDay(task.date, locale) })}</span>
                    </span>
                  </label>
                  {dropping !== task.id && <Button variant="ghost" size="sm" onClick={() => { setDropping(task.id); setReason(''); }}>{t('Drop')}</Button>}
                </div>
                {dropping === task.id && (
                  <form className="flex gap-2" onSubmit={e => { e.preventDefault(); drop(task.id); }}>
                    <Input autoFocus value={reason} onChange={e => setReason(e.target.value)} placeholder={t('Why is it not needed any more?')} className="h-11 bg-background" />
                    <Button type="submit" className="h-11" disabled={!reason.trim()}>{t('Drop it')}</Button>
                    <Button type="button" variant="ghost" className="h-11" onClick={() => setDropping(null)}>{t('Cancel')}</Button>
                  </form>
                )}
              </div>
            ))}
          </div>
        )}
        {mine.length === 0 && <p className="py-2 text-sm text-muted-foreground">{t('Nothing on your list for today.')}</p>}
        {mine.length > 0 && <Progress value={(done / mine.length) * 100} className="mb-2 h-2" />}
        {mine.map(task => (
          <div key={task.id} className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <label className="flex min-h-12 flex-1 cursor-pointer items-center gap-3 rounded-lg py-1">
                <Checkbox checked={task.done} onCheckedChange={() => dispatch({ type: 'task/toggle', id: task.id })} className="size-6" />
                <span className="flex flex-col">
                  <span className={task.done ? 'text-muted-foreground line-through' : 'font-medium'}>{lineText(taskLine(task), t)}</span>
                  <span className="text-xs text-muted-foreground">{task.blockId ? t(state.blocks.find(b => b.id === task.blockId)!.name) : t('Whole farm')}</span>
                </span>
              </label>
              <Button variant="ghost" size="icon" className="size-11" asChild>
                <label className="cursor-pointer" title={t('Add photo')}>
                  <Camera className="size-5" />
                  <span className="sr-only">{t('Add photo')}</span>
                  <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={e => attach(task.id, e.target.files?.[0])} />
                </label>
              </Button>
            </div>
            {task.photoIds.map(id => <PhotoThumb key={id} photoId={id} />)}
          </div>
        ))}
        <ComingUp personId={state.me} />
      </CardContent>
    </Card>
  );
}

const LOG_SHOWN = 6;

// What has happened on the farm today, written by the app as the team works.
export function TodayLogCard() {
  const { t, locale } = useLang();
  const { state } = useStore();
  const [all, setAll] = useState(false);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Clock className="size-4" /> {t('Today so far')}</CardTitle>
        <CardDescription>{t('Each line appears when somebody on the team taps, speaks or fills up.')}</CardDescription>
      </CardHeader>
      <CardContent>
        {state.log.length === 0 && <p className="text-sm text-muted-foreground">{t('Nothing recorded yet today.')}</p>}
        <ol className="flex flex-col divide-y">
          {(all ? state.log : state.log.slice(0, LOG_SHOWN)).map((e, i) => (
            <li key={state.log.length - i} className="flex gap-3 py-2.5 text-sm first:pt-0">
              <time className="w-12 shrink-0 tabular-nums text-muted-foreground">{formatTime(e.at, locale)}</time>
              <span className="min-w-0"><span className="font-medium">{t(state.people.find(p => p.id === e.who)!.name)}</span> · {lineText(e.line, t)}</span>
            </li>
          ))}
        </ol>
        {!all && state.log.length > LOG_SHOWN && <Button variant="ghost" className="mt-1 w-full" onClick={() => setAll(true)}>{t('Show {count} more', { count: state.log.length - LOG_SHOWN })}</Button>}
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
        <CardAction><Button variant="ghost" size="sm" asChild><Link to="/work?tab=tasks">{t('Give a task')}</Link></Button></CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {state.people.filter(p => p.role !== 'owner').map(p => {
          const tasks = state.tasks.filter(task => task.ownerId === p.id && task.date === today);
          const done = tasks.filter(task => task.done).length;
          const late = leftFromEarlier(state.tasks, p.id, today).length;
          return (
            <div key={p.id} className="flex flex-col gap-1.5">
              <div className="flex justify-between text-sm">
                <span className="font-medium">{t(p.name)}</span>
                <span className="tabular-nums text-muted-foreground">
                  {t('{done} of {total} done', { done, total: tasks.length })}
                  {late > 0 && <span className="ml-2 text-amber-800">{t('+{count} from earlier days', { count: late })}</span>}
                </span>
              </div>
              <Progress value={tasks.length ? (done / tasks.length) * 100 : 0} className="h-2" />
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

// Spoken reports from the others. A request can be handed to a worker from here.
export function InboxCard() {
  const { t, locale } = useLang();
  const { state, dispatch } = useStore();
  const workers = state.people.filter(p => p.role === 'worker');
  const messages = state.inbox.filter(m => m.authorId !== state.me);
  const personName = (id: string) => t(state.people.find(p => p.id === id)!.name);
  const give = (l: ReportLine, ownerId: string) =>
    dispatch({ type: 'task/add', task: { id: `said-${l.id}`, text: l.line.key, vars: l.line.vars, ownerId, blockId: l.blockId, date: isoToday(), done: false, photoIds: [] } });
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Mail className="size-4" /> {t('Reports from the team')}</CardTitle>
        <CardDescription>{t('What they said, sorted into lines')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {messages.length === 0 && <p className="text-sm text-muted-foreground">{t('No messages yet.')}</p>}
        {messages.map(m => (
          <div key={m.id} className={`flex flex-col gap-3 rounded-lg border p-3 ${m.read ? '' : 'border-sky-200 bg-sky-50'}`}>
            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>{personName(m.authorId)} · {formatTime(m.createdAt, locale)}</span>
              {!m.read && <Badge variant="secondary">{t('new')}</Badge>}
            </div>
            {m.lines.map(l => {
              const given = state.tasks.find(task => task.id === `said-${l.id}`);
              const place = state.blocks.find(b => b.id === l.blockId)?.name;
              const text = lineText(l.line, t);
              return (
                <div key={l.id} className="flex flex-col gap-1.5">
                  {l.kind !== 'fact' && <span className="text-xs font-medium text-sky-900">{t(KIND_LABEL[l.kind].label)}{l.kind === 'request' ? ` · ${personName(l.personId!)}` : ''}{place && !text.includes(place) ? ` · ${place}` : ''}</span>}
                  <p className="text-sm">{text}</p>
                  {(l.kind === 'need' || l.kind === 'note' || l.kind === 'request') && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {given ? <Badge variant="secondary">{t(given.done ? 'Done by {name}' : 'Given to {name}', { name: personName(given.ownerId) })}</Badge> : (
                        <>
                          <span className="text-sm text-muted-foreground">{t('Give to')}</span>
                          {workers.map(p => <Button key={p.id} size="sm" variant="outline" className="px-2" onClick={() => give(l, p.id)}>{t(p.name)}</Button>)}
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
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
            {canAck && <Button size="sm" variant="outline" onClick={() => dispatch({ type: 'alert/ack', id: a.id, task: null })}>{t('Acknowledge')}</Button>}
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
        {state.goals.map(g => (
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
  if (!demoWater.systems.length) return null;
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
        <CardAction><Button variant="ghost" size="sm" asChild><Link to="/blocks">{t('Open')}</Link></Button></CardAction>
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

// The newest weekly report the owner received: the lines an owner acts on, in the owner's own language.
export function LatestReportCard() {
  const { t, locale } = useLang();
  const { state } = useStore();
  const latest = state.weeklyReports[0];
  if (!latest) return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><FileText className="size-4" /> {t('Latest weekly report')}</CardTitle>
        <CardDescription>{t('No weekly report yet. The coordinator sends one from Report.')}</CardDescription>
      </CardHeader>
    </Card>
  );
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><FileText className="size-4" /> {t('Latest weekly report')}</CardTitle>
        <CardDescription>
          {t(state.people.find(p => p.id === latest.authorId)?.name ?? '')} · {t('Week {from} to {to}', { from: formatDay(latest.from, locale), to: formatDay(latest.to, locale) })}
        </CardDescription>
        <CardAction><Button variant="ghost" size="sm" asChild><Link to="/reports">{t('Open')}</Link></Button></CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 text-sm">
        {latest.sections.filter(sec => sec.title === 'Main concerns' || sec.title === 'Items needed').map(sec => (
          <div key={sec.title}>
            <p className="text-xs text-muted-foreground">{t(sec.title)}</p>
            {sec.lines.map((line, i) => <p key={i}>{lineText(line, t)}</p>)}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

// Jobs that cannot go on until the owner answers.
export function DecisionsCard() {
  const { t } = useLang();
  const { state, dispatch } = useStore();
  const waiting = state.works.filter(w => isOpen(w) && w.ownerDecides);
  // The answer also lands in the coordinator's reports, so nobody has to look for it.
  const decide = (w: Work, yes: boolean) => {
    const waitingFor = yes ? null : 'The owner said no';
    const line = { key: '{work}: {waiting}', vars: { work: w.text, waiting: yes ? 'The owner said yes' : 'The owner said no' } };
    dispatch({
      type: 'work/decide', id: w.id, waitingFor, date: isoToday(),
      message: { id: crypto.randomUUID(), authorId: state.me, createdAt: demoNow().toISOString(), read: false, lines: [{ id: crypto.randomUUID(), kind: 'fact', blockId: null, personId: null, line }] },
    });
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Hourglass className="size-4" /> {t('Waiting for your answer')}</CardTitle>
        <CardDescription>{t('The team cannot go on until you decide')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {waiting.length === 0 && <p className="text-sm text-muted-foreground">{t('Nothing waits for you.')}</p>}
        {waiting.map(w => (
          <Item key={w.id} variant="outline">
            <ItemContent>
              <ItemTitle className="text-base">{t(w.text)}</ItemTitle>
              <ItemDescription className="line-clamp-none">{t(w.who)} · {t(w.waitingFor!)}</ItemDescription>
            </ItemContent>
            <ItemActions>
              <Button onClick={() => decide(w, true)}>{t('Yes')}</Button>
              <Button variant="outline" onClick={() => decide(w, false)}>{t('No')}</Button>
            </ItemActions>
          </Item>
        ))}
      </CardContent>
    </Card>
  );
}

// The coordinator's end of the day. Each line goes into the weekly report and can become a Monday goal.
export function EveningCard() {
  const { t } = useLang();
  const { state, dispatch } = useStore();
  const [text, setText] = useState('');
  const todays = state.eveningUpdates.filter(e => e.date === isoToday());
  const save = () => {
    dispatch({ type: 'evening/add', update: { id: crypto.randomUUID(), authorId: state.me, date: isoToday(), text: text.trim() } });
    setText('');
  };
  return (
    <Card id="evening">
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Moon className="size-4" /> {t('Evening update')}</CardTitle>
        <CardDescription>{t('One line per item. It goes into the weekly report on its own.')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <Textarea rows={2} aria-label={t('Evening update')} placeholder={t('What does tomorrow need?')} value={text} onChange={e => setText(e.target.value)} />
        <Button className="w-fit" disabled={!text.trim()} onClick={save}>{t('Save evening update')}</Button>
        {todays.map(e => <p key={e.id} className="whitespace-pre-wrap rounded-md bg-muted/50 p-3 text-sm">{e.text}</p>)}
      </CardContent>
    </Card>
  );
}
