import { useState } from 'react';
import { IonAlert, IonButton, IonCard, IonCardContent, IonCardHeader, IonCardTitle, IonChip, IonInput, IonItem, IonLabel, IonList, IonSelect, IonSelectOption, IonBadge } from '@ionic/react';
import Shell from '../components/Shell';
import { useStore } from '../storeContext';
import { isChanging, currentCover, coverChange } from '../lib/analysis';
import type { Alert } from '../types';

export default function Today() {
  const { state, dispatch } = useStore();
  const me = state.people.find(p => p.id === state.me)!;
  const canAck = me.role !== 'worker';
  const [draft, setDraft] = useState('');
  const openUrgent = state.alerts.filter(a => a.level === 'urgent' && !a.acknowledged);
  const changing = state.blocks.filter(isChanging);
  const myOpenTasks = state.tasks.filter(t => t.ownerId === me.id && !t.done);

  const raise = () => {
    const text = draft.trim();
    if (!text) return;
    const alert: Alert = { id: crypto.randomUUID(), level: 'urgent', text, authorId: me.id, createdAt: new Date().toISOString(), acknowledged: false };
    dispatch({ type: 'alert/add', alert });
    setDraft('');
  };

  return (
    <Shell title="Today">
      <IonItem>
        <IonLabel>Signed in as (demo)</IonLabel>
        <IonSelect value={state.me} onIonChange={e => dispatch({ type: 'me/set', id: e.detail.value as string })}>
          {state.people.map(p => <IonSelectOption key={p.id} value={p.id}>{p.name}</IonSelectOption>)}
        </IonSelect>
      </IonItem>

      <IonCard>
        <IonCardHeader><IonCardTitle>Satellite (demo)</IonCardTitle></IonCardHeader>
        <IonCardContent>
          <p>Newest cloud-free image: {state.newestCloudFree}</p>
          <p>Blocks changing since the last snapshot:</p>
          {changing.length === 0 && <p>None</p>}
          {changing.map(b => (
            <p key={b.id}>{b.name}: cover {currentCover(b)}% ({coverChange(b)! > 0 ? '+' : ''}{coverChange(b)} pts)</p>
          ))}
        </IonCardContent>
      </IonCard>

      <IonCard>
        <IonCardHeader><IonCardTitle>Urgent alerts</IonCardTitle></IonCardHeader>
        <IonCardContent>
          {openUrgent.length === 0 && <p>No open urgent alerts (demo).</p>}
          {openUrgent.map(a => (
            <div key={a.id} className="alert-row">
              <IonBadge color="danger">urgent</IonBadge>
              <p>{a.text}</p>
              {canAck && <IonButton size="small" onClick={() => dispatch({ type: 'alert/ack', id: a.id })}>Acknowledge</IonButton>}
            </div>
          ))}
          <IonItem>
            <IonInput placeholder="Write an urgent note (demo)" value={draft} onIonInput={e => setDraft(e.detail.value ?? '')} />
          </IonItem>
          <IonButton expand="block" color="danger" onClick={raise}>Send urgent alert</IonButton>
        </IonCardContent>
      </IonCard>

      <IonCard>
        <IonCardHeader><IonCardTitle>My checklist today</IonCardTitle></IonCardHeader>
        <IonCardContent>
          <p>{myOpenTasks.length} task(s) still open (demo).</p>
          <IonButton routerLink="/checklist" expand="block">Open checklist</IonButton>
        </IonCardContent>
      </IonCard>

      <IonList inset>
        <IonItem routerLink="/satellite"><IonLabel>Satellite review</IonLabel><IonChip>5-day</IonChip></IonItem>
        <IonItem routerLink="/farms"><IonLabel>Farm registry</IonLabel></IonItem>
        <IonItem routerLink="/uploads"><IonLabel>Photos and worker uploads</IonLabel></IonItem>
      </IonList>

      <IonAlert
        isOpen={canAck && openUrgent.length > 0}
        header="Urgent alert"
        message={openUrgent[0]?.text ?? ''}
        buttons={[{ text: 'Acknowledge', handler: () => openUrgent[0] && dispatch({ type: 'alert/ack', id: openUrgent[0].id }) }]}
      />
    </Shell>
  );
}
