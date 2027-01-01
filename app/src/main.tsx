import './lib/live';
import { takeLinkFromAddress } from './lib/teamLink';
takeLinkFromAddress();
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
// farm must load before App: it hands a private build's water report to the modules App loads.
import { isPrivateBuild } from './farm';
import App from './App';
import { refreshFarm } from './lib/farmSync';

if (isPrivateBuild) document.title = 'Rota Unica · farm data, private';

// A phone that keeps the app open, or opens it from the home screen, would otherwise keep an old copy.
// Look for a new version when the app comes back to the front and every hour; autoUpdate then reloads into it.
registerSW({
  immediate: true,
  onRegisteredSW(_url, registration) {
    if (!registration) return;
    const check = () => { if (navigator.onLine) registration.update(); };
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
    setInterval(check, 60 * 60 * 1000);
  },
});

// A team phone checks for the farm's own data in the background; it reloads only when that changed.
void refreshFarm();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
