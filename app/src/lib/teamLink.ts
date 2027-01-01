// A team link looks like https://rotadaily.app/#join=CODE.SECRET. Read once when the app opens, kept for this tab until the
// person has answered, and taken off the address bar at once so it is not left in the history.
const PENDING = 'rota-link-pending';
export type PendingLink = { code: string; secret: string };

export function takeLinkFromAddress(): void {
  const m = location.hash.match(/^#join=([A-Z0-9]+)\.([A-Z0-9]+)$/i);
  if (!m) return;
  try { sessionStorage.setItem(PENDING, JSON.stringify({ code: m[1].toUpperCase(), secret: m[2].toUpperCase() })); } catch { /* private mode: nothing kept */ }
  history.replaceState(null, '', `${location.pathname}${location.search}#/today`);
}
export const pendingLink = (): PendingLink | null => { try { return JSON.parse(sessionStorage.getItem(PENDING) ?? 'null'); } catch { return null; } };
export const clearPendingLink = () => { try { sessionStorage.removeItem(PENDING); } catch { /* nothing kept */ } };
