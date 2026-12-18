import { IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent } from '@ionic/react';
import { weekly } from '../data';

export default function Reports() {
  return (
    <IonPage>
      <IonHeader><IonToolbar><IonTitle>Weekly reports</IonTitle></IonToolbar></IonHeader>
      <IonContent className="ion-padding">
        <IonCard>
          <IonCardHeader><IonCardTitle>Friday report (demo)</IonCardTitle></IonCardHeader>
          <IonCardContent><ul>{weekly.friday.map(x => <li key={x}>{x}</li>)}</ul></IonCardContent>
        </IonCard>
        <IonCard>
          <IonCardHeader><IonCardTitle>Monday goals (demo)</IonCardTitle></IonCardHeader>
          <IonCardContent><ul>{weekly.monday.map(x => <li key={x}>{x}</li>)}</ul></IonCardContent>
        </IonCard>
      </IonContent>
    </IonPage>
  );
}
