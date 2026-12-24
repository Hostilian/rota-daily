import { useRef, useState } from 'react';
import Page from '@/components/Page';
import { useLang } from '@/i18n';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { useStore } from '@/storeContext';
import { proposalsFromTranscript } from '@/lib/voice';
import { demoNow, formatDay, isoToday } from '@/lib/dates';
import type { Goal, InboxMessage, Proposal, Task, VoiceNote } from '@/types';

// Minimal typing for the browser speech API (not in every TypeScript lib).
type SpeechResultEvent = { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> };
type SpeechRecognitionLike = { lang: string; continuous: boolean; interimResults: boolean; onresult: ((e: SpeechResultEvent) => void) | null; start(): void; stop(): void };
type SpeechCtor = new () => SpeechRecognitionLike;

const speechCtor = (): SpeechCtor | undefined => {
  const w = window as unknown as { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};

export default function Voice() {
  const { t, locale } = useLang();
  const speechLang = locale;
  const { state, dispatch } = useStore();
  const [transcript, setTranscript] = useState('');
  const [listening, setListening] = useState(false);
  const recogRef = useRef<SpeechRecognitionLike | null>(null);
  const Ctor = speechCtor();
  const me = state.people.find(p => p.id === state.me)!;
  const transcriptText = transcript.trim();

  const toggleListening = () => {
    if (!Ctor) return;
    if (listening) {
      recogRef.current?.stop();
      setListening(false);
      return;
    }
    const rec = new Ctor();
    rec.lang = speechLang;
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = e => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) setTranscript(prev => `${prev} ${e.results[i][0].transcript}`.trim());
      }
    };
    rec.start();
    recogRef.current = rec;
    setListening(true);
  };

  const makeProposals = () => {
    if (!transcript.trim()) return;
    const proposals = proposalsFromTranscript(transcript, isoToday(), state.people, state.blocks, () => crypto.randomUUID());
    const note: VoiceNote = { id: crypto.randomUUID(), createdAt: demoNow().toISOString(), transcript: transcript.trim(), proposals };
    dispatch({ type: 'voice/add', note });
    setTranscript('');
  };

  // A worker's note goes to the coordinators' inbox as it was said. Nothing else changes.
  const sendToCoordinator = () => {
    if (!transcriptText) return;
    const message: InboxMessage = { id: crypto.randomUUID(), authorId: me.id, text: transcriptText, createdAt: demoNow().toISOString(), read: false };
    dispatch({ type: 'inbox/add', message });
    setTranscript('');
  };

  const approve = (noteId: string, p: Proposal) => {
    const ownerId = p.ownerId ?? me.id;
    const task: Task | null = p.kind === 'task'
      ? { id: crypto.randomUUID(), text: p.text, ownerId, blockId: p.blockId, date: p.due, done: false, photoIds: [] }
      : null;
    const goal: Goal | null = p.kind === 'goal'
      ? { id: crypto.randomUUID(), text: p.text, ownerId, due: p.due, done: false, source: 'voice' }
      : null;
    dispatch({ type: 'proposal/approve', noteId, proposalId: p.id, task, goal });
  };

  return (
    <Page title={t('Voice notes')}>
      <p className="text-sm text-muted-foreground">
        {t('Speak or type a note. The app turns each sentence into a proposed goal or task. Nothing changes until you approve it.')}
      </p>
      {!Ctor && <p className="text-sm">{t('Voice input is not available in this browser. Type or paste the note instead.')}</p>}
      <Button size="lg" variant={listening ? 'destructive' : 'default'} disabled={!Ctor} onClick={toggleListening}>
        {listening ? t('Stop listening') : t('Start listening ({lang})', { lang: speechLang })}
      </Button>
      <Textarea
        aria-label={t('Transcript')}
        placeholder={t('Transcript')}
        rows={4}
        value={transcript}
        onChange={e => setTranscript(e.target.value)}
      />
      <div className="flex flex-wrap gap-2">
        {!transcriptText && (
          <Button variant="outline" onClick={() => setTranscript(t('Check the filter at Block 02 tomorrow. Worker B repairs the drip line at Block 04 by Friday.'))}>{t('Try an example')}</Button>
        )}
        <Button disabled={!transcriptText} onClick={makeProposals}>{t('Turn into proposals')}</Button>
        {me.role === 'worker' && (
          <Button variant="outline" disabled={!transcriptText} onClick={sendToCoordinator}>{t('Send to the coordinator')}</Button>
        )}
      </div>

      {state.voiceNotes.map(n => (
        <Card key={n.id}>
          <CardContent className="flex flex-col gap-3">
            <p className="text-sm italic text-muted-foreground">“{n.transcript}”</p>
            {n.proposals.map(p => (
              <div key={p.id} className="flex flex-col gap-2 rounded-md border p-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium">{p.text}</p>
                  <Badge variant={p.status === 'approved' ? 'default' : 'outline'}>{t(p.status)}</Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  {t(p.kind)} · {t('due {date}', { date: formatDay(p.due, locale) })}{p.blockId ? ` · ${t(state.blocks.find(b => b.id === p.blockId)!.name)}` : ''}{p.ownerId ? ` · ${t(state.people.find(x => x.id === p.ownerId)!.name)}` : ''}
                </p>
                {p.status === 'pending' && (
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => approve(n.id, p)}>{t('Approve')}</Button>
                    <Button size="sm" variant="outline" onClick={() => dispatch({ type: 'proposal/reject', noteId: n.id, proposalId: p.id })}>{t('Reject')}</Button>
                  </div>
                )}
              </div>
            ))}
            <p className="text-xs text-muted-foreground">{t('{count} proposal(s) from this note', { count: n.proposals.length })}</p>
          </CardContent>
        </Card>
      ))}
    </Page>
  );
}
