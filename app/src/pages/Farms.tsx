import { useState } from 'react';
import { IonButton, IonInput, IonItem, IonLabel, IonList, IonSelect, IonSelectOption, IonNote } from '@ionic/react';
import Shell from '../components/Shell';
import { useStore } from '../storeContext';
import { currentCover } from '../lib/analysis';
import type { Block } from '../types';

export default function Farms() {
  const { state, dispatch } = useStore();
  const [name, setName] = useState('');
  const [area, setArea] = useState('');
  const [farmId, setFarmId] = useState(state.farms[0].id);

  const add = () => {
    const areaHa = Number(area);
    if (!name.trim() || !(areaHa > 0)) return;
    const block: Block = {
      id: `B-${String(state.blocks.length + 1).padStart(2, '0')}`,
      name: `${name.trim()} (demo)`,
      farmId,
      areaHa,
      stage: 'A',
      cover: [],
      polygon: [[38.5685, -7.9085], [38.5685, -7.9055], [38.5655, -7.9055], [38.5655, -7.9085]],
    };
    dispatch({ type: 'block/add', block });
    setName('');
    setArea('');
  };

  return (
    <Shell title="Farm registry" back>
      {state.farms.map(f => (
        <div key={f.id}>
          <h3>{f.name}</h3>
          <IonList inset>
            {state.blocks.filter(b => b.farmId === f.id).map(b => (
              <IonItem key={b.id}>
                <IonLabel>
                  <h2>{b.name}</h2>
                  <p>ID {b.id} · {b.areaHa} ha · stage {b.stage} (demo)</p>
                </IonLabel>
                <IonNote slot="end">{currentCover(b) ?? 'no snapshot'}{currentCover(b) !== null ? '%' : ''}</IonNote>
              </IonItem>
            ))}
          </IonList>
        </div>
      ))}
      <h3>Add a block (demo)</h3>
      <IonList inset>
        <IonItem>
          <IonSelect label="Farm" value={farmId} onIonChange={e => setFarmId(e.detail.value as string)}>
            {state.farms.map(f => <IonSelectOption key={f.id} value={f.id}>{f.name}</IonSelectOption>)}
          </IonSelect>
        </IonItem>
        <IonItem><IonInput label="Block name" value={name} onIonInput={e => setName(e.detail.value ?? '')} /></IonItem>
        <IonItem><IonInput label="Area (ha)" type="number" value={area} onIonInput={e => setArea(e.detail.value ?? '')} /></IonItem>
      </IonList>
      <IonButton expand="block" onClick={add}>Add block</IonButton>
    </Shell>
  );
}
