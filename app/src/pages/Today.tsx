import { useState } from 'react';
import { Link } from 'react-router';
import { AlertTriangle, Bell, CheckSquare, Droplets, Image, Leaf, Mail, MessageSquare, Satellite, Sparkles, Volume2, Warehouse } from 'lucide-react';
import Page from '@/components/Page';
import { useLang } from '@/i18n';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Textarea } from '@/components/ui/textarea';
import { useStore } from '@/storeContext';
import { currentCover, coverChange, isChanging } from '@/lib/analysis';
import { rankZones } from '@/lib/ranking';
import { DEMO_ZONES, demoImageDates } from '@/lib/zonesDemo';
import { isoToday } from '@/lib/dates';
import type { Alert } from '@/types';

// Anomalies combine satellite, probe and irrigation readings. Demo values, not live data.
const anomalies = [
  { id: 'an1', source: 'Soil probe', icon: Droplets, text: 'Reading missing for 6 hours at Block 03 (demo)', level: 'urgent' as const },
  { id: 'an2', source: 'Irrigation', icon: Droplets, text: 'Pump pressure below target at Block 02 (demo)', level: 'info' as const },
  { id: 'an3', source: 'Nitrogen ranking', icon: Leaf, text: 'Two zones in the lower band this week: walk there first (demo)', level: 'info' as const },
];

export default function Today() {
  const { t, locale } = useLang();
  const { state, dispatch } = useStore();
  const me = state.people.find(p => p.id === state.me)!;
  const canAck = me.role !== 'worker';
  const [draft, setDraft] = useState('');
  const [suggestion, setSuggestion] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const openUrgent = state.alerts.filter(a => a.level === 'urgent' && !a.acknowledged);
  const unreadInbox = state.inbox.filter(m => !m.read);
  const zoneBands = rankZones(DEMO_ZONES);
  const walkFirst = DEMO_ZONES.filter(z => zoneBands[z.id] === 'lower');
  const imageDates = demoImageDates();
  const today = isoToday();
  const todays = state.tasks.filter(task => task.date === today);
  const doneToday = todays.filter(task => task.done).length;
  const myOpen = todays.filter(task => task.ownerId === me.id && !task.done).length;
  const goalsDone = state.goals.filter(g => g.done).length;
  const goalPct = state.goals.length ? Math.round((goalsDone / state.goals.length) * 100) : 0;
  const totalHa = state.blocks.reduce((a, b) => a + b.areaHa, 0).toFixed(1);
  const team = state.people.filter(p => p.role !== 'owner');

  const raise = () => {
    const text = draft.trim();
    if (!text) return;
    const alert: Alert = { id: crypto.randomUUID(), level: 'urgent', text, authorId: me.id, createdAt: new Date().toISOString(), acknowledged: false };
    dispatch({ type: 'alert/add', alert });
    setDraft('');
  };

  const sendSuggestion = () => {
    const text = suggestion.trim();
    if (!text) return;
    dispatch({ type: 'suggestion/add', suggestion: { id: crypto.randomUUID(), text, authorId: me.id, createdAt: new Date().toISOString() } });
    setSuggestion('');
  };

  const summary = t('Today, {done} of {total} checklist tasks are done. {zones} zone(s) in the lower nitrogen band this week. {urgent} urgent alert(s) open. Demo values.', {
    done: doneToday,
    total: todays.length,
    zones: walkFirst.length,
    urgent: openUrgent.length,
  });
  const readAloud = () => {
    if (!('speechSynthesis' in window)) return;
    const u = new SpeechSynthesisUtterance(summary);
    u.lang = locale;
    u.onend = () => setSpeaking(false);
    setSpeaking(true);
    speechSynthesis.speak(u);
  };

  return (
    <Page title={t('Today')} subtitle={`${today} · ${totalHa} ha · ${t('{count} blocks', { count: state.blocks.length })}`}>
      {/* Hero */}
      <Card className="border-0 bg-gradient-to-br from-emerald-700 to-emerald-500 text-white shadow-md">
        <CardContent className="flex flex-col gap-4 p-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm text-white/90">{t('Demo Farm A')} · {t('nitrogen ranking this week')}</p>
            <p className="text-4xl font-bold tracking-tight">{t('{count} zones to walk first', { count: walkFirst.length })}</p>
            <p className="mt-1 text-sm text-white/90">{walkFirst.map(z => t(z.name)).join(', ')} · {t('image {date} (demo)', { date: imageDates.imageUsed })}</p>
            <Button variant="secondary" size="sm" asChild className="mt-3"><Link to="/zones">{t('Open the ranking')}</Link></Button>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex -space-x-2">
              {team.map(p => (
                <Avatar key={p.id} className="size-9 ring-2 ring-emerald-600">
                  <AvatarFallback className="bg-white text-emerald-700">{t(p.name).replace(' (demo)', '').split(' ').map(w => w[0]).join('')}</AvatarFallback>
                </Avatar>
              ))}
            </div>
            <Button variant="secondary" size="sm" onClick={readAloud} disabled={speaking || !('speechSynthesis' in window)}>
              <Volume2 /> {speaking ? t('Reading…') : t('Read summary')}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label={t('Tasks done today')} value={`${doneToday}/${todays.length}`} hint={t('{count} open for you', { count: myOpen })} icon={CheckSquare} />
        <Kpi label={t('Zones to walk first')} value={String(walkFirst.length)} hint={t('lower nitrogen band')} icon={Leaf} />
        <Kpi label={t('Open urgent alerts')} value={String(openUrgent.length)} hint={openUrgent.length ? t('needs attention') : t('all clear')} icon={Bell} />
        <Kpi label={t('Goals done')} value={`${goalPct}%`} hint={t('{done} of {total} this week', { done: goalsDone, total: state.goals.length })} icon={Sparkles} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Satellite */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Satellite className="size-4" /> {t('Satellite (demo)')}</CardTitle>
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
                    <span className="flex items-center gap-2 text-muted-foreground">
                      {cover === null ? t('no snapshot') : `${cover}%`}
                      {isChanging(b) && <Badge variant="secondary">{coverChange(b)! > 0 ? '+' : ''}{coverChange(b)} {t('pts')}</Badge>}
                    </span>
                  </div>
                  <Progress value={cover ?? 0} className="h-2" />
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* Anomalies */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><AlertTriangle className="size-4" /> {t('Anomalies (demo)')}</CardTitle>
            <CardDescription>{t('Satellite, probe and irrigation signals in one list')}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {anomalies.map(a => (
              <div key={a.id} className="flex items-start gap-3 rounded-lg border p-3">
                <div className={`flex size-8 shrink-0 items-center justify-center rounded-md ${a.level === 'urgent' ? 'bg-red-100 text-red-700' : 'bg-sky-100 text-sky-700'}`}>
                  <a.icon className="size-4" />
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{t(a.source)}</span>
                  <span className="text-sm">{t(a.text)}</span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Alerts */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Bell className="size-4" /> {t('Urgent alerts')}</CardTitle>
            <CardDescription>{t('Coordinators get a pop-up until they acknowledge')}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {openUrgent.length === 0 && <p className="text-sm text-muted-foreground">{t('No open urgent alerts (demo).')}</p>}
            {openUrgent.map(a => (
              <div key={a.id} className="flex flex-col gap-2 rounded-lg border border-red-200 bg-red-50 p-3">
                <Badge variant="destructive" className="w-fit">{t('urgent')}</Badge>
                <p className="text-sm">{t(a.text)}</p>
                {canAck && <Button size="sm" variant="outline" className="w-fit" onClick={() => dispatch({ type: 'alert/ack', id: a.id })}>{t('Acknowledge')}</Button>}
              </div>
            ))}
            <Input placeholder={t('Write an urgent note (demo)')} value={draft} onChange={e => setDraft(e.target.value)} />
            <Button variant="destructive" onClick={raise}>{t('Send urgent alert')}</Button>
          </CardContent>
        </Card>

        {/* Inbox from workers (coordinators and owner) */}
        {canAck && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Mail className="size-4" /> {t('Messages from the team')}</CardTitle>
              <CardDescription>{t('Worker voice notes sent to the coordinator (demo)')}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {state.inbox.length === 0 && <p className="text-sm text-muted-foreground">{t('No messages yet (demo).')}</p>}
              {state.inbox.map(m => (
                <div key={m.id} className={`flex flex-col gap-2 rounded-lg border p-3 ${m.read ? '' : 'border-sky-200 bg-sky-50'}`}>
                  <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span>{t(state.people.find(p => p.id === m.authorId)!.name)} · {new Date(m.createdAt).toLocaleString(locale)}</span>
                    {!m.read && <Badge variant="secondary">{t('new')}</Badge>}
                  </div>
                  <p className="text-sm">{t(m.text)}</p>
                  {!m.read && <Button size="sm" variant="outline" className="w-fit" onClick={() => dispatch({ type: 'inbox/read', id: m.id })}>{t('Mark as read')}</Button>}
                </div>
              ))}
              {unreadInbox.length > 0 && <p className="text-xs text-muted-foreground">{t('{count} unread', { count: unreadInbox.length })}</p>}
            </CardContent>
          </Card>
        )}

        {/* Checklist + goals */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><CheckSquare className="size-4" /> {t("This week's goals")}</CardTitle>
            <CardDescription>{t('{pct}% done · {count} checklist task(s) open for you today', { pct: goalPct, count: myOpen })}</CardDescription>
            <CardAction><Button variant="ghost" size="sm" asChild><Link to="/checklist">{t('Checklist')}</Link></Button></CardAction>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Progress value={goalPct} />
            {state.goals.slice(0, 3).map(g => (
              <div key={g.id} className="flex items-center justify-between gap-2 text-sm">
                <span className={g.done ? 'text-muted-foreground line-through' : ''}>{t(g.text)}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{t('due {date}', { date: g.due })}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Suggestions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><MessageSquare className="size-4" /> {t('Suggestions and improvements')}</CardTitle>
          <CardDescription>{t('Anyone can leave an idea for the app or the farm (demo, stored on this device)')}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <Textarea rows={2} placeholder={t('Write a suggestion (demo)')} value={suggestion} onChange={e => setSuggestion(e.target.value)} />
          <Button variant="outline" className="w-fit" onClick={sendSuggestion}>{t('Send suggestion')}</Button>
          {state.suggestions.map(s => (
            <p key={s.id} className="rounded-md bg-muted/50 p-3 text-sm">
              <span className="font-medium">{t(state.people.find(p => p.id === s.authorId)!.name)}:</span> {s.text}
            </p>
          ))}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Button variant="outline" asChild><Link to="/farms"><Warehouse /> {t('Farm registry')}</Link></Button>
        <Button variant="outline" asChild><Link to="/uploads"><Image /> {t('Photos and uploads')}</Link></Button>
        <Button variant="outline" asChild><Link to="/map"><Sparkles /> {t('Farm map')}</Link></Button>
      </div>

      <Dialog open={canAck && openUrgent.length > 0}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>{t('Urgent alert')}</DialogTitle>
            <DialogDescription>{openUrgent[0] ? t(openUrgent[0].text) : ''}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button onClick={() => openUrgent[0] && dispatch({ type: 'alert/ack', id: openUrgent[0].id })}>{t('Acknowledge')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Page>
  );
}

function Kpi({ label, value, hint, icon: Icon }: { label: string; value: string; hint: string; icon: typeof Bell }) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-2 p-4">
        <div className="flex items-center justify-between text-muted-foreground">
          <span className="text-xs font-medium uppercase tracking-wide">{label}</span>
          <Icon className="size-4" />
        </div>
        <span className="text-2xl font-semibold">{value}</span>
        <span className="text-xs text-muted-foreground">{hint}</span>
      </CardContent>
    </Card>
  );
}
