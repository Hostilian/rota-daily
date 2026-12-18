import { Navigate, Route, Routes } from 'react-router-dom';
import { IonApp, IonRouterOutlet, IonTabBar, IonTabButton, IonTabs, IonIcon, IonLabel, setupIonicReact } from '@ionic/react';
import { IonReactHashRouter } from '@ionic/react-router';
import { home, map, checkbox, document, mic } from 'ionicons/icons';
import { StoreProvider } from './store';
import Today from './pages/Today';
import MapPage from './pages/MapPage';
import Checklist from './pages/Checklist';
import Reports from './pages/Reports';
import Voice from './pages/Voice';
import Satellite from './pages/Satellite';
import Farms from './pages/Farms';
import Uploads from './pages/Uploads';

import '@ionic/react/css/core.css';
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';
import '@ionic/react/css/padding.css';
import '@ionic/react/css/palettes/dark.system.css';
import './app.css';

setupIonicReact();

export default function App() {
  return (
    <IonApp>
      <StoreProvider>
        <IonReactHashRouter>
          <IonTabs>
            <IonRouterOutlet>
              <Routes>
                <Route path="/today" element={<Today />} />
                <Route path="/map" element={<MapPage />} />
                <Route path="/checklist" element={<Checklist />} />
                <Route path="/reports" element={<Reports />} />
                <Route path="/voice" element={<Voice />} />
                <Route path="/satellite" element={<Satellite />} />
                <Route path="/farms" element={<Farms />} />
                <Route path="/uploads" element={<Uploads />} />
                <Route path="*" element={<Navigate to="/today" replace />} />
              </Routes>
            </IonRouterOutlet>
            <IonTabBar slot="bottom">
              <IonTabButton tab="today" href="/today"><IonIcon icon={home} /><IonLabel>Today</IonLabel></IonTabButton>
              <IonTabButton tab="map" href="/map"><IonIcon icon={map} /><IonLabel>Map</IonLabel></IonTabButton>
              <IonTabButton tab="checklist" href="/checklist"><IonIcon icon={checkbox} /><IonLabel>Checklist</IonLabel></IonTabButton>
              <IonTabButton tab="reports" href="/reports"><IonIcon icon={document} /><IonLabel>Reports</IonLabel></IonTabButton>
              <IonTabButton tab="voice" href="/voice"><IonIcon icon={mic} /><IonLabel>Voice</IonLabel></IonTabButton>
            </IonTabBar>
          </IonTabs>
        </IonReactHashRouter>
      </StoreProvider>
    </IonApp>
  );
}
