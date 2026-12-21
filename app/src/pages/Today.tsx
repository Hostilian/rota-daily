import { useState } from 'react';
import { Link } from 'react-router';
import { AlertTriangle, Bell, CheckSquare, Droplets, Image, Leaf, MessageSquare, Satellite, Sparkles, Volume2, Warehouse } from 'lucide-react';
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
  const { t } = useLang();
  const { state, dispatch } = useStore();
  const me = state.people.find(p => p.id === state.me)!;
  const canAck = me.role !== 'worker';
  const [draft, setDraft] = useState('');
  const [suggestion, setSuggestion] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const openUrgent = state.alerts.filter(a => a.level === 'urgent' && !a.acknowledged);
  const zoneBands = rankZones(DEMO_ZONES);
  const walkFirst = DEMO_ZONES.filter(z => zoneBands[z.id] === 'lower');
  const imageDates = demoImageDates();
  const today = isoToday();
  const todays = state.tasks.filter(t => t.date === today);
  const doneToday = todays.filter(t => t.done).length;
  const myOpen = todays.filter(t => t.ownerId === me.id && !t.done).length;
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

  const summary = `Today, ${doneToday} of ${todays.length} checklist tasks are done. ${walkFirst.length} zone${walkFirst.length === 1 ? ' is' : 's are'} in the lower nitrogen band this week. ${openUrgent.length} urgent alert${openUrgent.length === 1 ? '' : 's'} open. Demo values.`;
  const readAloud = () => {
    if (!('speechSynthesis' in window)) return;
    const u = new SpeechSynthesisUtterance(summary);
    u.lang = 'en-GB';
    u.onend = () => setSpeaking(false);
    setSpeaking(true);
    speechSynthesis.speak(u);
  };

  return (
    <Page title={t('today.title')} subtitle={`${today} · ${totalHa} ha · ${state.blocks.length} blocks`}>
      {/* Hero */}
      <Card className="border-0 bg-gradient-to-br from-emerald-700 to-emerald-500 text-white shadow-md">
        <CardContent className="flex flex-col gap-4 p-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm text-white/90">Demo Farm A · nitrogen ranking this week</p>
            <p className="text-4xl font-bold tracking-tight">{walkFirst.length} zones to walk first</p>
            <p className="mt-1 text-sm text-white/90">{walkFirst.map(z => z.name).join(', ')} · image {imageDates.imageUsed} (demo)</p>
            <Button variant="secondary" size="sm" asChild className="mt-3"><Link to="/zones">Open the ranking</Link></Button>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex -space-x-2">
              {team.map(p => (
                <Avatar key={p.id} className="size-9 ring-2 ring-emerald-600">
                  <AvatarFallback className="bg-white text-emerald-700">{p.name.replace(' (demo)', '').split(' ').map(w => w[0]).join('')}</AvatarFallback>
                </Avatar>
              ))}
            </div>
            <Button variant="secondary" size="sm" onClick={readAloud} disabled={speaking || !('speechSynthesis' in window)}>
              <Volume2 /> {speaking ? 'Reading…' : 'Read summary'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Tasks done today" value={`${doneToday}/${todays.length}`} hint={`${myOpen} open for you`} icon={CheckSquare} />
        <Kpi label="Zones to walk first" value={String(walkFirst.length)} hint="lower nitrogen band" icon={Leaf} />
        <Kpi label="Open urgent alerts" value={String(openUrgent.length)} hint={openUrgent.length ? 'needs attention' : 'all clear'} icon={Bell} />
        <Kpi label="Goals done" value={`${goalPct}%`} hint={`${goalsDone} of ${state.goals.length} this week`} icon={Sparkles} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Satellite */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Satellite className="size-4" /> Satellite (demo)</CardTitle>
            <CardDescription>Green cover per block, one snapshot every 5 days</CardDescription>
            <CardAction><Button variant="ghost" size="sm" asChild><Link to="/satellite">Open</Link></Button></CardAction>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {state.blocks.map(b => {
              const cover = currentCover(b);
              return (
                <div key={b.id} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{b.name}</span>
                    <span className="flex items-center gap-2 text-muted-foreground">
                      {cover === null ? 'no snapshot' : `${cover}%`}
                      {isChanging(b) && <Badge variant="secondary">{coverChange(b)! > 0 ? '+' : ''}{coverChange(b)} pts</Badge>}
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
            <CardTitle className="flex items-center gap-2"><AlertTriangle className="size-4" /> Anomalies (demo)</CardTitle>
            <CardDescription>Satellite, probe and irrigation signals in one list</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {anomalies.map(a => (
              <div key={a.id} className="flex items-start gap-3 rounded-lg border p-3">
                <div className={`flex size-8 shrink-0 items-center justify-center rounded-md ${a.level === 'urgent' ? 'bg-red-100 text-red-700' : 'bg-sky-100 text-sky-700'}`}>
                  <a.icon className="size-4" />
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{a.source}</span>
                  <span className="text-sm">{a.text}</span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Alerts */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Bell className="size-4" /> Urgent alerts</CardTitle>
            <CardDescription>Coordinators get a pop-up until they acknowledge</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {openUrgent.length === 0 && <p className="text-sm text-muted-foreground">No open urgent alerts (demo).</p>}
            {openUrgent.map(a => (
              <div key={a.id} className="flex flex-col gap-2 rounded-lg border border-red-200 bg-red-50 p-3">
                <Badge variant="destructive" className="w-fit">urgent</Badge>
                <p className="text-sm">{a.text}</p>
                {canAck && <Button size="sm" variant="outline" className="w-fit" onClick={() => dispatch({ type: 'alert/ack', id: a.id })}>Acknowledge</Button>}
              </div>
            ))}
            <Input placeholder="Write an urgent note (demo)" value={draft} onChange={e => setDraft(e.target.value)} />
            <Button variant="destructive" onClick={raise}>Send urgent alert</Button>
          </CardContent>
        </Card>

        {/* Checklist + goals */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><CheckSquare className="size-4" /> This week's goals</CardTitle>
            <CardDescription>{goalPct}% done · {myOpen} checklist task(s) open for you today</CardDescription>
            <CardAction><Button variant="ghost" size="sm" asChild><Link to="/checklist">Checklist</Link></Button></CardAction>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Progress value={goalPct} />
            {state.goals.slice(0, 3).map(g => (
              <div key={g.id} className="flex items-center justify-between gap-2 text-sm">
                <span className={g.done ? 'text-muted-foreground line-through' : ''}>{g.text}</span>
                <span className="shrink-0 text-xs text-muted-foreground">due {g.due}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Suggestions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><MessageSquare className="size-4" /> Suggestions and improvements</CardTitle>
          <CardDescription>Anyone can leave an idea for the app or the farm (demo, stored on this device)</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <Textarea rows={2} placeholder="Write a suggestion (demo)" value={suggestion} onChange={e => setSuggestion(e.target.value)} />
          <Button variant="outline" className="w-fit" onClick={sendSuggestion}>Send suggestion</Button>
          {state.suggestions.map(s => (
            <p key={s.id} className="rounded-md bg-muted/50 p-3 text-sm">
              <span className="font-medium">{state.people.find(p => p.id === s.authorId)?.name}:</span> {s.text}
            </p>
          ))}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Button variant="outline" asChild><Link to="/farms"><Warehouse /> Farm registry</Link></Button>
        <Button variant="outline" asChild><Link to="/uploads"><Image /> Photos and uploads</Link></Button>
        <Button variant="outline" asChild><Link to="/map"><Sparkles /> Farm map</Link></Button>
      </div>

      <Dialog open={canAck && openUrgent.length > 0}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Urgent alert</DialogTitle>
            <DialogDescription>{openUrgent[0]?.text ?? ''}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button onClick={() => openUrgent[0] && dispatch({ type: 'alert/ack', id: openUrgent[0].id })}>Acknowledge</Button>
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
