import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, Check, Mic, Square, X } from 'lucide-react';
import Page from '@/components/Page';
import { useLang } from '@/i18n';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { demoNow, formatDay, isoToday } from '@/lib/dates';
import { logLine } from '@/lib/log';
import { demoWater } from '@/lib/reportTemplates';
import { farm } from '@/farm';
import { SPEECH_ERRORS, SPEECH_FAILED, speechInput } from '@/lib/speech';
import { joinSpeech, linesFromTranscript, missing, taskDone, TEXT_KINDS, type SpokenLine, type TextKind } from '@/lib/voice';
import { isRequest, lineAction, saveActions, type When } from '@/lib/voiceSave';
import { lineText } from '@/lib/weeklyReport';
import { useStore } from '@/storeContext';
import { KIND_LABEL } from '@/lib/spokenKinds';
import type { Role } from '@/types';

const HINT: Record<Role, { text: string }> = {
  worker: { text: 'Say what you did, what is broken and what you need. It becomes a report for the coordinator, and your tasks are ticked off.' },
  coordinator: { text: 'Say who does what, and when. It becomes a checklist for each worker.' },
  owner: { text: 'Say what you want done and by whom. It goes onto their list.' },
};
const EXAMPLE: Record<Role, { text: string }> = {
  worker: { text: 'I cleaned the filters at Ribeira and a valve at Moinho is broken. Ribeira had less water because the pump stopped. Tractor 2 took 80 litres at 1650 hours. We need two new valves.' },
  coordinator: { text: 'Afonso cleans the filters at Cerro tomorrow and Xavier checks the drip line at Chaparral by Friday. Call the pump company today.' },
  owner: { text: 'Ask Benedita for a second fence quote by Friday. The new drip lines at Cerro look good.' },
};

const when = (): When => ({ today: isoToday(), now: demoNow().toISOString(), newId: () => crypto.randomUUID() });

// Speak, check the lines, save. The same three steps for everybody; only the examples and the button differ.
export default function Voice() {
  const { t, locale } = useLang();
  const { state, dispatch } = useStore();
  const [text, setText] = useState('');
  const [live, setLive] = useState(''); // what is being heard right now, not finished yet
  const [listening, setListening] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [lines, setLines] = useState<SpokenLine[]>([]);
  const [saved, setSaved] = useState<SavedLine[]>([]);
  const [savedBy, setSavedBy] = useState(state.me);
  const recording = useRef<{ stop(): void } | null>(null);
  const Recognition = speechInput();
  const me = state.people.find(p => p.id === state.me)!;

  const sort = (said: string) => {
    setSaved([]);
    setLines(linesFromTranscript(said, state, demoWater.systems, isoToday(), () => crypto.randomUUID()));
  };

  const listen = () => {
    if (!Recognition) return;
    const rec = new Recognition();
    const before = text.trim();
    let said = before;
    rec.lang = locale;
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = e => {
      const results = Array.from(e.results);
      said = joinSpeech([before, ...results.filter(r => r.isFinal).map(r => r[0].transcript)]);
      setText(said);
      setLive(results.filter(r => !r.isFinal).map(r => r[0].transcript).join(' '));
    };
    rec.onerror = e => setProblem(SPEECH_ERRORS[e.error] ?? SPEECH_FAILED);
    // Also runs when the phone stops listening by itself after a silence.
    rec.onend = () => {
      setListening(false);
      setLive('');
      if (said) sort(said);
    };
    setProblem(null);
    setSaved([]);
    setLines([]);
    rec.start();
    recording.current = rec;
    setListening(true);
  };

  const change = (id: string, part: Partial<SpokenLine>) => setLines(lines.map(l => (l.id === id ? { ...l, ...part } : l)));
  const incomplete = lines.some(l => missing(l, state));

  const save = () => {
    setSavedBy(me.id);
    setSaved(lines.map(l => ({ line: l, request: isRequest(l, state), label: label(l) })));
    for (const action of saveActions(lines, state, demoWater.systems, when())) dispatch(action);
    setLines([]);
    setText('');
  };
  const label = (l: SpokenLine): string => (l.fact ? lineText(logLine(state, lineAction(l, state, demoWater.systems, when())!)!, t) : l.text);

  return (
    <Page title={t('Voice')}>
      <Card>
        <CardContent className="flex flex-col items-center gap-4 text-center">
          <Button
            className={`size-24 rounded-full [&_svg]:size-10! ${listening ? 'animate-pulse' : ''}`}
            variant={listening ? 'destructive' : 'default'}
            disabled={!Recognition}
            aria-label={t(listening ? 'Stop and sort it' : 'Tap and speak')}
            onClick={listening ? () => recording.current!.stop() : listen}
          >
            {listening ? <Square /> : <Mic />}
          </Button>
          <p className="text-lg font-semibold">{t(listening ? 'Stop and sort it' : 'Tap and speak')}</p>
          <p className="max-w-md text-sm text-muted-foreground">{t(HINT[me.role].text)}</p>
          {live && <p className="text-lg italic" aria-live="polite">{live}</p>}
          {problem && <p role="alert" className="text-sm font-medium text-red-800">{t(problem)}</p>}
          {!Recognition && <p className="text-sm">{t('Voice input is not available in this browser. Type or paste the note instead.')}</p>}
          <Textarea aria-label={t('What was said')} placeholder={t('What you say appears here. You can also type.')} rows={3} value={text} onChange={e => setText(e.target.value)} />
          <div className="flex flex-wrap justify-center gap-2">
            {false && !text.trim() && !farm && <Button variant="outline" className="h-11" disabled={listening} onClick={() => { const example = t(EXAMPLE[me.role].text); setText(example); sort(example); }}>{t('Try an example')}</Button>}
            {text.trim() && <Button variant="outline" className="h-11" disabled={listening} onClick={() => sort(text)}>{t('Sort it into lines')}</Button>}
          </div>
        </CardContent>
      </Card>

      {lines.length > 0 && (
        <section className="flex flex-col gap-3">
          <div>
            <h2 className="text-lg font-semibold">{t('Is this right?')}</h2>
            <p className="text-sm text-muted-foreground">{t('Correct what the app misunderstood. Nothing is saved yet.')}</p>
          </div>
          {lines.map(l => <LineCard key={l.id} line={l} label={l.fact && !missing(l, state) ? label(l) : ''} change={part => change(l.id, part)} remove={() => setLines(lines.filter(x => x.id !== l.id))} />)}
          <Button className="h-12 text-base" disabled={incomplete} onClick={save}><Check /> {t(me.role === 'worker' ? 'Send to the coordinator' : 'Save it')}</Button>
          {incomplete && <p className="text-center text-sm text-muted-foreground">{t('Answer the yellow questions first.')}</p>}
        </section>
      )}

      {saved.length > 0 && <SavedCard saved={saved} by={savedBy} />}
    </Page>
  );
}

const chip = (active: boolean) => `h-11 ${active ? 'border-emerald-700 bg-emerald-50 text-emerald-900' : 'bg-white'}`;

function LineCard({ line, label, change, remove }: { line: SpokenLine; label: string; change: (part: Partial<SpokenLine>) => void; remove: () => void }) {
  const { t, locale } = useLang();
  const { state } = useStore();
  const gap = missing(line, state);
  const { fact } = line;
  const place = state.blocks.find(b => b.id === line.blockId)?.name;
  const machine = state.machines.find(m => m.id === (fact?.type === 'fill' ? fact.machineId : line.machineId));
  const ticks = line.kind === 'done' ? taskDone(state, line) : undefined;
  const hasPerson = line.kind === 'task' || line.kind === 'done' || line.kind === 'goal';
  return (
    <Card className={gap ? 'border-amber-300 bg-amber-50' : ''}>
      <CardContent className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          {fact ? <Badge variant="secondary">{t(KIND_LABEL[fact.type].label)}</Badge> : (
            <Select value={line.kind} onValueChange={v => change({ kind: v as TextKind })}>
              <SelectTrigger className="bg-white" aria-label={t('What kind of line is this?')}><SelectValue /></SelectTrigger>
              <SelectContent>{TEXT_KINDS.map(k => <SelectItem key={k} value={k}>{t(KIND_LABEL[k].label)}</SelectItem>)}</SelectContent>
            </Select>
          )}
          <Button variant="ghost" size="icon" className="size-11" aria-label={t('Remove this line')} onClick={remove}><X /></Button>
        </div>
        {fact ? <p className="font-medium">{label || (fact.type === 'water' && t('Water at {place}: {reason}', { place: demoWater.systems.find(s => s.id === fact.systemId)!.name, reason: t(fact.reason) }))}</p>
          : <Input className="h-11 bg-white font-medium" aria-label={t('Text of the line')} value={line.text} onChange={e => change({ text: e.target.value })} />}
        {hasPerson && (
          <div className="flex flex-wrap items-center gap-2">
            {gap === 'person' && <span className="w-full text-sm font-medium text-amber-900">{t('Who does it?')}</span>}
            {state.people.filter(p => p.role !== 'owner').map(p => (
              <Button key={p.id} variant="outline" className={chip(p.id === line.personId)} aria-pressed={p.id === line.personId} onClick={() => change({ personId: p.id })}>{t(p.name)}</Button>
            ))}
          </div>
        )}
        {gap === 'makeUp' || (fact?.type === 'water' && fact.less) ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-full text-sm font-medium">{t('Will the missing water be made up?')}</span>
            {[true, false].map(yes => <Button key={`${yes}`} variant="outline" className={chip(fact?.type === 'water' && fact.makeUp === yes)} onClick={() => fact?.type === 'water' && change({ fact: { ...fact, makeUp: yes } })}>{t(yes ? 'Yes' : 'No')}</Button>)}
          </div>
        ) : null}
        {gap === 'meter' && <p className="text-sm font-medium text-amber-900">{t('{machine}: the meter was at {hours}. Remove this line and say it again.', { machine: t(machine!.name), hours: machine!.hours.toLocaleString(locale) })}</p>}
        <p className="text-sm text-muted-foreground">
          {[place, line.kind === 'task' || line.kind === 'goal' ? t('due {date}', { date: formatDay(line.due, locale) }) : null, ticks ? t('ticks off: {task}', { task: t(ticks.text) }) : null].filter(Boolean).join(' · ')}
        </p>
      </CardContent>
    </Card>
  );
}

type SavedLine = { line: SpokenLine; request: boolean; label: string };

// Shows where each line went, and lets the visitor of the demo look at it as the other person.
function SavedCard({ saved, by }: { saved: SavedLine[]; by: string }) {
  const { t } = useLang();
  const { state, dispatch } = useStore();
  const me = state.people.find(p => p.id === by)!;
  const name = (id: string) => t(state.people.find(p => p.id === id)!.name);
  const others = me.role === 'worker' ? ['coord'] : [...new Set(saved.filter(s => s.line.kind === 'task' && s.line.personId !== me.id).map(s => s.line.personId!))];
  return (
    <Card className="border-emerald-300 bg-emerald-50">
      <CardHeader><CardTitle className="flex items-center gap-2"><Check className="size-5 text-emerald-800" /> {t('Saved. This is where it went:')}</CardTitle></CardHeader>
      <CardContent className="flex flex-col gap-4">
        <ul className="flex flex-col divide-y divide-emerald-200">
          {saved.map(({ line, request, label }) => {
            const { to, where } = KIND_LABEL[line.fact?.type ?? (line.kind as TextKind)];
            return (
              <li key={line.id} className="py-2.5 first:pt-0">
                <p className="font-medium">{label}</p>
                <Link to={to} className="text-sm text-emerald-900 underline">
                  {request ? t('Asked the coordinator to give it to {name}', { name: name(line.personId!) }) : line.kind === 'task' ? t('The list of {name}', { name: name(line.personId!) }) : t(where)}
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="flex flex-wrap gap-2">
          {others.map(id => <Button key={id} variant="outline" className="h-11 bg-white" asChild><Link to="/today" onClick={() => dispatch({ type: 'me/set', id })}>{t('See it as {name}', { name: name(id) })} <ArrowRight /></Link></Button>)}
        </div>
        <p className="text-sm text-emerald-950/70">{t('In this demo everything stays on this device. In the finished app it reaches the other person’s phone.')}</p>
      </CardContent>
    </Card>
  );
}
