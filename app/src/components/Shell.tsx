import type { ReactNode } from 'react';
import { IonBackButton, IonButtons, IonContent, IonHeader, IonPage, IonTitle, IonToolbar } from '@ionic/react';

// Every page shows the demo label so no fake value can be mistaken for a live one.
export default function Shell({ title, back, children }: { title: string; back?: boolean; children: ReactNode }) {
  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          {back && (
            <IonButtons slot="start">
              <IonBackButton defaultHref="/today" />
            </IonButtons>
          )}
          <IonTitle>{title}</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding">
        <p className="demo-label">DEMO · fake data only</p>
        {children}
      </IonContent>
    </IonPage>
  );
}
