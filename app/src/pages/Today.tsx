import { IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonBadge, IonButton } from '@ionic/react';
import { alerts, farm, blocks } from '../data';
import { useState } from 'react';

export default function Today() {
  const [seen, setSeen] = useState<string[]>(alerts.filter(a => a.seen).map(a => a.id));
  return (
    <IonPage>
      <IonHeader><IonToolbar><IonTitle>Today · {farm.name}</IonTitle></IonToolbar></IonHeader>
      <IonContent className="ion-padding">
        <IonCard>
          <IonCardHeader><IonCardTitle>Alerts</IonCardTitle></IonCardHeader>
          <IonCardContent>
            {alerts.filter(a => !seen.includes(a.id)).map(a => (
              <div key={a.id} style={{ marginBottom: 12 }}>
                <IonBadge color={a.level === 'urgent' ? 'danger' : 'medium'}>{a.level}</IonBadge>
                <p>{a.text}</p>
                <IonButton size="small" onClick={() => setSeen([...seen, a.id])}>Mark as seen</IonButton>
              </div>
            ))}
            {alerts.every(a => seen.includes(a.id)) && <p>No open alerts (demo).</p>}
          </IonCardContent>
        </IonCard>
        <IonCard>
          <IonCardHeader><IonCardTitle>Blocks (demo)</IonCardTitle></IonCardHeader>
          <IonCardContent>
            {blocks.map(b => <p key={b.id}>{b.name}: {b.trees} trees · green cover {b.greenCover[0]}%</p>)}
          </IonCardContent>
        </IonCard>
      </IonContent>
    </IonPage>
  );
}
