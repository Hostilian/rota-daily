import { IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonList, IonItem, IonCheckbox, IonLabel, IonNote } from '@ionic/react';
import { tasks as initial } from '../data';
import { useState } from 'react';

export default function Tasks() {
  const [tasks, setTasks] = useState(initial);
  const toggle = (id: string) => setTasks(tasks.map(t => (t.id === id ? { ...t, done: !t.done } : t)));
  return (
    <IonPage>
      <IonHeader><IonToolbar><IonTitle>Checklist</IonTitle></IonToolbar></IonHeader>
      <IonContent>
        <IonList>
          {tasks.map(t => (
            <IonItem key={t.id}>
              <IonCheckbox slot="start" checked={t.done} onIonChange={() => toggle(t.id)} />
              <IonLabel className="ion-text-wrap">
                {t.text}<br /><IonNote>{t.owner}</IonNote>
              </IonLabel>
            </IonItem>
          ))}
        </IonList>
      </IonContent>
    </IonPage>
  );
}
