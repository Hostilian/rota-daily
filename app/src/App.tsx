import { HashRouter, Navigate, Route, Routes } from 'react-router';
import { StoreProvider } from './store';
import Layout from './components/Layout';
import Today from './pages/Today';
import Work from './pages/Work';
import Blocks from './pages/Blocks';
import Reports from './pages/Reports';
import Voice from './pages/Voice';
import Water from './pages/Water';
import Phenology from './pages/Phenology';
import Satellite from './pages/Satellite';
import Spray from './pages/Spray';
import Machines from './pages/Machines';
import Crews from './pages/Crews';
import CrewDay from './pages/CrewDay';
import Samples from './pages/Samples';
import './index.css';
import 'leaflet/dist/leaflet.css';

export default function App() {
  return (
    <StoreProvider>
      <HashRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/today" element={<Today />} />
            <Route path="/work" element={<Work />} />
            <Route path="/blocks" element={<Blocks />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/voice" element={<Voice />} />
            <Route path="/water" element={<Water />} />
            <Route path="/spray" element={<Spray />} />
            <Route path="/machines" element={<Machines />} />
            <Route path="/crews" element={<Crews />} />
            <Route path="/crew-day" element={<CrewDay />} />
            <Route path="/samples" element={<Samples />} />
            <Route path="/phenology" element={<Phenology />} />
            <Route path="/satellite" element={<Satellite />} />
          </Route>
          <Route path="*" element={<Navigate to="/today" replace />} />
        </Routes>
      </HashRouter>
    </StoreProvider>
  );
}
