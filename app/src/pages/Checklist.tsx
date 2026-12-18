import { useState } from 'react';
import { IonButton, IonCheckbox, IonInput, IonItem, IonLabel, IonList, IonSelect, IonSelectOption, IonSegment, IonSegmentButton } from '@ionic/react';
import Shell from '../components/Shell';
import PhotoThumb from '../components/PhotoThumb';
import { useStore } from '../storeContext';
import { savePhoto } from '../photos';
import { isoToday } from '../lib/dates';
import type { Task } from '../types';

export default function Checklist() {
  const { state, dispatch } = useStore();
  const me = state.people.find(p => p.id === state.me)!;
  const isCoordinator = me.role !== 'worker';
  const [viewId, setViewId] = useState(state.me);
  const [text, setText] = useState('');
  const [blockId, setBlockId] = useState('');
  const [ownerId, setOwnerId] = useState(state.people.find(p => p.role === 'worker')!.id);
  const today = isoToday();
  const shown = state.tasks.filter(t => t.ownerId === viewId && t.date === today);
  const workers = state.people.filter(p => p.role === 'worker');

  const delegate = () => {
    if (!text.trim()) return;
    const task: Task = { id: crypto.randomUUID(), text: text.trim(), ownerId, blockId: blockId || null, date: today, done: false, photoIds: [] };
    dispatch({ type: 'task/add', task });
    setViewId(ownerId);
    setText('');
  };

  const attach = async (taskId: string, file: File | undefined) => {
    if (!file) return;
    const photoId = crypto.randomUUID();
    await savePhoto(photoId, file);
    dispatch({ type: 'task/photo', id: taskId, photoId });
  };

  return (
    <Shell title="Daily checklist">
      <IonSegment value={viewId} onIonChange={e => setViewId(e.detail.value as string)} scrollable>
        {state.people.filter(p => p.role !== 'owner').map(p => <IonSegmentButton key={p.id} value={p.id}><IonLabel>{p.name.replace(' (demo)', '')}</IonLabel></IonSegmentButton>)}
      </IonSegment>
      <h3>{today} · {shown.filter(t => t.done).length} of {shown.length} done</h3>
      <IonList inset>
        {shown.length === 0 && <IonItem><IonLabel>No tasks today (demo).</IonLabel></IonItem>}
        {shown.map(t => (
          <IonItem key={t.id} lines="full">
            <IonCheckbox slot="start" checked={t.done} onIonChange={() => dispatch({ type: 'task/toggle', id: t.id })} />
            <IonLabel className="ion-text-wrap">
              <h2>{t.text}</h2>
              <p>{t.blockId ? state.blocks.find(b => b.id === t.blockId)?.name : 'Whole farm'}</p>
              {t.photoIds.map(id => <PhotoThumb key={id} photoId={id} />)}
              <label className="photo-button">
                Add photo
                <input type="file" accept="image/*" capture="environment" hidden onChange={e => attach(t.id, e.target.files?.[0])} />
              </label>
            </IonLabel>
          </IonItem>
        ))}
      </IonList>

      {isCoordinator && (
        <>
          <h3>Delegate a task (demo)</h3>
          <IonList inset>
            <IonItem><IonInput label="Task" value={text} onIonInput={e => setText(e.detail.value ?? '')} /></IonItem>
            <IonItem>
              <IonSelect label="Person" value={ownerId} onIonChange={e => setOwnerId(e.detail.value as string)}>
                {workers.map(p => <IonSelectOption key={p.id} value={p.id}>{p.name}</IonSelectOption>)}
              </IonSelect>
            </IonItem>
            <IonItem>
              <IonSelect label="Block" value={blockId} onIonChange={e => setBlockId(e.detail.value as string)}>
                <IonSelectOption value="">Whole farm</IonSelectOption>
                {state.blocks.map(b => <IonSelectOption key={b.id} value={b.id}>{b.name}</IonSelectOption>)}
              </IonSelect>
            </IonItem>
          </IonList>
          <IonButton expand="block" onClick={delegate}>Add task</IonButton>
        </>
      )}
    </Shell>
  );
}
