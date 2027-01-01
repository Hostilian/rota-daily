// The farm's own data comes from the team's server to its phones only, never in the app's code or public build.
// The phone keeps a copy for working offline; the copy goes as soon as the server says the phone is no longer in the
// team, or that the team has no farm data.
export const FARM_CACHE = 'rota-farm-v1';
const TEAM_KEY = 'rota-team-v1';

type TeamOnPhone = { code: string; key?: string };
const team = (): TeamOnPhone | null => {
  try { const t = JSON.parse(localStorage.getItem(TEAM_KEY) ?? 'null') as TeamOnPhone | null; return t?.key ? t : null; } catch { return null; }
};

// Read before the app is drawn, so every screen sees the same farm.
export function cachedFarm<T>(): T | null {
  const t = team();
  if (!t) return null;
  try {
    const c = JSON.parse(localStorage.getItem(FARM_CACHE) ?? 'null') as { code: string; farm: T } | null;
    return c && c.code === t.code ? c.farm : null;
  } catch { return null; }
}

const post = (t: TeamOnPhone, what: string, body: unknown = {}) =>
  fetch(`/api/team/${t.code}/${what}`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-member-key': t.key! }, body: JSON.stringify(body) });

// Fetch the latest; reload only when it changed. Offline or a server hiccup leaves the copy as it is.
export async function refreshFarm(): Promise<void> {
  const t = team();
  const had = localStorage.getItem(FARM_CACHE);
  if (!t) { if (had) { localStorage.removeItem(FARM_CACHE); location.reload(); } return; }
  let r: Response;
  try { r = await post(t, 'farm'); } catch { return; }
  if (r.status === 200) {
    const next = JSON.stringify({ code: t.code, farm: (await r.json() as { farm: unknown }).farm });
    if (next !== had) { localStorage.setItem(FARM_CACHE, next); location.reload(); }
  } else if (r.status === 401 || r.status === 403 || r.status === 404) {
    if (had) { localStorage.removeItem(FARM_CACHE); location.reload(); }
  }
}

export async function uploadFarm(farm: unknown | null): Promise<'ok' | 'bad' | 'denied' | 'offline'> {
  const t = team();
  if (!t) return 'denied';
  let r: Response;
  try { r = await post(t, 'farm', { farm }); } catch { return 'offline'; }
  if (r.status === 200) { localStorage.removeItem(FARM_CACHE); await refreshFarm(); return 'ok'; }
  return r.status === 400 || r.status === 413 ? 'bad' : 'denied';
}

export type Phone = { phone: string; personId: string; role: string; joined: string | null; viaLink?: boolean; thisPhone: boolean };
export async function phones(): Promise<Phone[] | null> {
  const t = team();
  if (!t) return null;
  try { const r = await post(t, 'members'); return r.ok ? (await r.json() as { phones: Phone[] }).phones : null; } catch { return null; }
}
// The team link, for an owner: its state, a new one (which replaces the old), or off. The owner's phone keeps the last link it
// made so it can be copied again; nobody else's phone has it.
export const LINK_KEY = 'rota-team-link-v1';
export const linkUrl = (code: string, secret: string) => `${location.origin}${location.pathname}#join=${code}.${secret}`;
export async function teamLink(what: 'status' | 'new' | 'off'): Promise<{ on: boolean; url: string | null; made: string | null } | null> {
  const t = team();
  if (!t) return null;
  try {
    const r = await post(t, 'link', what === 'status' ? { status: true } : what === 'off' ? { off: true } : {});
    if (!r.ok) return null;
    const j = await r.json() as { on?: boolean; secret?: string; made?: string | null };
    if (j.secret) localStorage.setItem(LINK_KEY, JSON.stringify({ code: t.code, url: linkUrl(t.code, j.secret), made: j.made }));
    if (what === 'off' || j.on === false) localStorage.removeItem(LINK_KEY);
    const kept = JSON.parse(localStorage.getItem(LINK_KEY) ?? 'null') as { code: string; url: string } | null;
    return { on: Boolean(j.secret) || Boolean(j.on), url: kept && kept.code === t.code ? kept.url : null, made: j.made ?? null };
  } catch { return null; }
}

export async function removePhone(phone: string): Promise<boolean> {
  const t = team();
  if (!t) return false;
  try { return (await post(t, 'remove', { phone })).ok; } catch { return false; }
}
