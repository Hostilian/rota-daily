import { useState } from 'react';
import { IonButton, IonInput, IonItem, IonLabel, IonList, IonSelect, IonSelectOption } from '@ionic/react';
import Shell from '../components/Shell';
import PhotoThumb from '../components/PhotoThumb';
import { useStore } from '../storeContext';
import { savePhoto } from '../photos';

export default function Uploads() {
  const { state, dispatch } = useStore();
  const me = state.people.find(p => p.id === state.me)!;
  const [file, setFile] = useState<File | null>(null);
  const [caption, setCaption] = useState('');
  const [blockId, setBlockId] = useState('');

  const save = async () => {
    if (!file) return;
    const photoId = crypto.randomUUID();
    await savePhoto(photoId, file);
    dispatch({
      type: 'upload/add',
      upload: { id: crypto.randomUUID(), authorId: me.id, blockId: blockId || null, caption: caption.trim(), createdAt: new Date().toISOString(), photoId },
    });
    setFile(null);
    setCaption('');
  };

  return (
    <Shell title="Photos and uploads" back>
      <IonList inset>
        <IonItem>
          <IonLabel>Photo (demo)</IonLabel>
          <input type="file" accept="image/*" capture="environment" onChange={e => setFile(e.target.files?.[0] ?? null)} />
        </IonItem>
        <IonItem><IonInput label="Caption" value={caption} onIonInput={e => setCaption(e.detail.value ?? '')} /></IonItem>
        <IonItem>
          <IonSelect label="Block" value={blockId} onIonChange={e => setBlockId(e.detail.value as string)}>
            <IonSelectOption value="">Whole farm</IonSelectOption>
            {state.blocks.map(b => <IonSelectOption key={b.id} value={b.id}>{b.name}</IonSelectOption>)}
          </IonSelect>
        </IonItem>
      </IonList>
      <IonButton expand="block" disabled={!file} onClick={save}>Save upload</IonButton>
      <h3>Uploads</h3>
      {state.uploads.length === 0 && <p>No uploads yet (demo).</p>}
      {state.uploads.map(u => (
        <div key={u.id} className="upload-row">
          <PhotoThumb photoId={u.photoId} />
          <p>
            <strong>{state.people.find(p => p.id === u.authorId)?.name}</strong> ·{' '}
            {state.blocks.find(b => b.id === u.blockId)?.name ?? 'Whole farm'} · {new Date(u.createdAt).toLocaleString()}
          </p>
          <p>{u.caption || '(no caption)'}</p>
        </div>
      ))}
    </Shell>
  );
}
