import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import { isPrivateBuild } from './farm';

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

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
