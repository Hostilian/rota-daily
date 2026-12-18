import { IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardContent, IonButton, IonList, IonItem, IonLabel } from '@ionic/react';
import { useState } from 'react';
import { cannedVoice } from '../data';

// Demo only: shows a canned example, no live AI or microphone upload.
export default function Voice() {
  const [shown, setShown] = useState(false);
  return (
    <IonPage>
      <IonHeader><IonToolbar><IonTitle>Voice note (demo)</IonTitle></IonToolbar></IonHeader>
      <IonContent className="ion-padding">
        <IonButton expand="block" onClick={() => setShown(true)}>Play demo voice note</IonButton>
        {shown && (
          <IonCard>
            <IonCardContent>
              <p><strong>Transcript:</strong> {cannedVoice.transcript}</p>
              <IonList>{cannedVoice.checklist.map(c => <IonItem key={c}><IonLabel className="ion-text-wrap">{c}</IonLabel></IonItem>)}</IonList>
            </IonCardContent>
          </IonCard>
        )}
      </IonContent>
    </IonPage>
  );
}
