import { useRef, useState } from 'react';
import { IonButton, IonItem, IonLabel, IonList, IonBadge, IonTextarea, IonNote } from '@ionic/react';
import Shell from '../components/Shell';
import { useStore } from '../storeContext';
import { proposalsFromTranscript } from '../lib/voice';
import { isoToday } from '../lib/dates';
import type { Goal, Proposal, Task, VoiceNote } from '../types';

// Minimal typing for the browser speech API (not in every TypeScript lib).
type SpeechResultEvent = { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> };
type SpeechRecognitionLike = { lang: string; continuous: boolean; interimResults: boolean; onresult: ((e: SpeechResultEvent) => void) | null; start(): void; stop(): void };
type SpeechCtor = new () => SpeechRecognitionLike;

const speechCtor = (): SpeechCtor | undefined => {
  const w = window as unknown as { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};

export default function Voice() {
  const { state, dispatch } = useStore();
  const [transcript, setTranscript] = useState('');
  const [listening, setListening] = useState(false);
  const recogRef = useRef<SpeechRecognitionLike | null>(null);
  const Ctor = speechCtor();
  const me = state.people.find(p => p.id === state.me)!;

  const toggleListening = () => {
    if (!Ctor) return;
    if (listening) {
      recogRef.current?.stop();
      setListening(false);
      return;
    }
    const rec = new Ctor();
    rec.lang = 'pt-PT';
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = e => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) setTranscript(t => `${t} ${e.results[i][0].transcript}`.trim());
      }
    };
    rec.start();
    recogRef.current = rec;
    setListening(true);
  };

  const makeProposals = () => {
    if (!transcript.trim()) return;
    const proposals = proposalsFromTranscript(transcript, isoToday(), state.people, state.blocks, () => crypto.randomUUID());
    const note: VoiceNote = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), transcript: transcript.trim(), proposals };
    dispatch({ type: 'voice/add', note });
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
    <Shell title="Voice notes">
      <p>Speak or type a note. The app turns each sentence into a proposed goal or task. Nothing changes until you approve it.</p>
      {!Ctor && <p>Voice input is not available in this browser (demo). Type or paste the note instead.</p>}
      <IonButton expand="block" disabled={!Ctor} color={listening ? 'danger' : 'primary'} onClick={toggleListening}>
        {listening ? 'Stop listening' : 'Start listening (pt-PT)'}
      </IonButton>
      <IonItem>
        <IonTextarea label="Transcript (demo)" autoGrow value={transcript} onIonInput={e => setTranscript(e.detail.value ?? '')} />
      </IonItem>
      <IonButton expand="block" onClick={makeProposals}>Turn into proposals</IonButton>

      {state.voiceNotes.map(n => (
        <IonList key={n.id} inset>
          <IonItem lines="none"><IonLabel className="ion-text-wrap"><p>"{n.transcript}"</p></IonLabel></IonItem>
          {n.proposals.map(p => (
            <IonItem key={p.id}>
              <IonLabel className="ion-text-wrap">
                <h2>{p.text}</h2>
                <p>{p.kind} · due {p.due}{p.blockId ? ` · ${p.blockId}` : ''}{p.ownerId ? ` · ${state.people.find(x => x.id === p.ownerId)?.name}` : ''}</p>
              </IonLabel>
              {p.status === 'pending' ? (
                <>
                  <IonButton size="small" slot="end" onClick={() => approve(n.id, p)}>Approve</IonButton>
                  <IonButton size="small" slot="end" fill="outline" onClick={() => dispatch({ type: 'proposal/reject', noteId: n.id, proposalId: p.id })}>Reject</IonButton>
                </>
              ) : (
                <IonBadge slot="end" color={p.status === 'approved' ? 'success' : 'medium'}>{p.status}</IonBadge>
              )}
            </IonItem>
          ))}
          <IonNote className="ion-padding-start">{n.proposals.length} proposal(s) from this note (demo)</IonNote>
        </IonList>
      ))}
    </Shell>
  );
}
