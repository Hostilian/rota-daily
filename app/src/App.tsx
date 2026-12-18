import { Navigate, Route, Routes } from 'react-router-dom';
import { IonApp, IonRouterOutlet, IonTabBar, IonTabButton, IonTabs, IonIcon, IonLabel, setupIonicReact } from '@ionic/react';
import { IonReactHashRouter } from '@ionic/react-router';
import { home, checkbox, document, mic } from 'ionicons/icons';
import Today from './pages/Today';
import Tasks from './pages/Tasks';
import Reports from './pages/Reports';
import Voice from './pages/Voice';

import '@ionic/react/css/core.css';
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';
import '@ionic/react/css/padding.css';
import '@ionic/react/css/palettes/dark.system.css';

setupIonicReact();

export default function App() {
  return (
    <IonApp>
      <IonReactHashRouter>
        <IonTabs>
          <IonRouterOutlet>
            <Routes>
              <Route path="/today" element={<Today />} />
              <Route path="/checklist" element={<Tasks />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/voice" element={<Voice />} />
              <Route path="*" element={<Navigate to="/today" replace />} />
            </Routes>
          </IonRouterOutlet>
          <IonTabBar slot="bottom">
            <IonTabButton tab="today" href="/today"><IonIcon icon={home} /><IonLabel>Today</IonLabel></IonTabButton>
            <IonTabButton tab="checklist" href="/checklist"><IonIcon icon={checkbox} /><IonLabel>Checklist</IonLabel></IonTabButton>
            <IonTabButton tab="reports" href="/reports"><IonIcon icon={document} /><IonLabel>Reports</IonLabel></IonTabButton>
            <IonTabButton tab="voice" href="/voice"><IonIcon icon={mic} /><IonLabel>Voice</IonLabel></IonTabButton>
          </IonTabBar>
        </IonTabs>
      </IonReactHashRouter>
    </IonApp>
  );
}
