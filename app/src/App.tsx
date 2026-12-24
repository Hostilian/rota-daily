import { HashRouter, Navigate, Route, Routes } from 'react-router';
import { StoreProvider } from './store';
import Layout from './components/Layout';
import Today from './pages/Today';
import Outputs from './pages/Outputs';
import MapPage from './pages/MapPage';
import Checklist from './pages/Checklist';
import Reports from './pages/Reports';
import Voice from './pages/Voice';
import ZoneRanking from '@/pages/ZoneRanking';
import Satellite from './pages/Satellite';
import Farms from './pages/Farms';
import Uploads from './pages/Uploads';
import Phenology from './pages/Phenology';
import './index.css';
import 'leaflet/dist/leaflet.css';

export default function App() {
  return (
    <StoreProvider>
      <HashRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/today" element={<Today />} />
            <Route path="/map" element={<MapPage />} />
            <Route path="/checklist" element={<Checklist />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/voice" element={<Voice />} />
            <Route path="/satellite" element={<Satellite />} />
            <Route path="/zones" element={<ZoneRanking />} />
            <Route path="/outputs" element={<Outputs />} />
            <Route path="/farms" element={<Farms />} />
            <Route path="/phenology" element={<Phenology />} />
            <Route path="/uploads" element={<Uploads />} />
          </Route>
          <Route path="*" element={<Navigate to="/today" replace />} />
        </Routes>
      </HashRouter>
    </StoreProvider>
  );
}
