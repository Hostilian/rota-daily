import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import { seedState } from './data';
import { cleanCode, isCode } from './lib/sync';
import { cursor, received, sendable, teamReduce, teamState, UNDO_MS, type Team } from './lib/teamSession';
import { setRealClock } from './lib/dates';
import { refreshFarm } from './lib/farmSync';
import { session, type SessionAction } from './lib/undo';
import { StoreContext, type Sharing } from './storeContext';
import type { Role, State } from './types';

const KEY = 'rota-daily-demo-v11';
const TEAM_KEY = 'rota-team-v1';
// Every two minutes while the app is in front, and at once when it is opened or a change is made. Ten phones open
// eight hours a day make about 72,000 calls a month, inside the 125,000 the free Netlify plan allows each site.
const POLL_MS = 120_000;

// One phone on its own (the default), or one phone of a team that shares every change through the server.
export function StoreProvider({ children }: { children: ReactNode }) {
  const [team, setTeam] = useState<Team | null>(loadTeam);
  setRealClock(!!team?.key); // a member phone is the real farm: real clock, real day (joining or leaving switches it at once)
  const [local, dispatchLocal] = useReducer(session, undefined, () => ({ state: load(), before: [] }));
  useEffect(() => { if (!team) localStorage.setItem(KEY, JSON.stringify(local.state)); }, [local.state, team]);

  const teamView = useMemo(() => (team ? teamState(team) : null), [team]);
  const state = teamView ?? local.state;

  const dispatch = useCallback((action: SessionAction) => {
    if (team) setTeam(t => (t ? teamReduce(t, action) : t));
    else dispatchLocal(action);
  }, [team]);

  const sharing = useSync(team, setTeam, local.state.me);
  const canUndo = team ? team.undoable.length > 0 : local.before.length > 0;
  return <StoreContext.Provider value={{ state, canUndo, dispatch, sharing }}>{children}</StoreContext.Provider>;
}

function load(): State {
  const saved = localStorage.getItem(KEY);
  return saved ? { ...seedState(), ...(JSON.parse(saved) as Partial<State>) } : seedState();
}

function loadTeam(): Team | null {
  try {
    const t = JSON.parse(localStorage.getItem(TEAM_KEY) ?? 'null') as Team | null;
    const ok = t && isCode(t.code) ? t : null;
    setRealClock(!!ok?.key); // before the first screen is drawn
    return ok;
  } catch {
    return null;
  }
}

type Status = Sharing['status'];
const keyHeader = (t: Team): Record<string, string> => (t.key ? { 'x-member-key': t.key } : {});

function useSync(team: Team | null, setTeam: (f: (t: Team | null) => Team | null) => void, localMe: string): Sharing {
  const [status, setStatus] = useState<Status>(team ? 'syncing' : 'off');
  const [lastOk, setLastOk] = useState<string | null>(null);
  const [refused, setRefused] = useState(0);
  const busy = useRef(false);
  const latest = useRef(team);
  latest.current = team;

  useEffect(() => {
    if (team) localStorage.setItem(TEAM_KEY, JSON.stringify(team));
    else localStorage.removeItem(TEAM_KEY);
  }, [team]);
  // Joining with an invite (or starting a team) gives this phone a key: fetch the farm's own data now, not only at the
  // next start. It reloads the page only when the data changed.
  const teamKey = team?.key;
  useEffect(() => { if (teamKey) void refreshFarm(); }, [teamKey]);

  const syncNow = useCallback(async () => {
    const t = latest.current;
    if (!t || busy.current) return;
    busy.current = true;
    setStatus('syncing');
    try {
      let more = true;
      let sent = sendable(t);
      let after = cursor(t);
      while (more) {
        const r = await fetch(`/api/team/${t.code}/sync`, { method: 'POST', headers: { 'content-type': 'application/json', ...keyHeader(t) }, body: JSON.stringify({ after, entries: sent }) });
        if (r.status === 404 || r.status === 401) { setStatus('gone'); return; }
        if (!r.ok) throw new Error(`sync ${r.status}`);
        const body = (await r.json()) as { entries: Team['stored']; more: boolean; refused?: string[] };
        if (body.refused?.length) setRefused(n => n + body.refused!.length);
        setTeam(x => (x && x.code === t.code ? received(x, body.entries, body.refused) : x));
        after = body.entries.length ? body.entries[body.entries.length - 1].seq : after;
        more = body.more;
        sent = [];
      }
      setLastOk(new Date().toISOString());
      setStatus('ok');
    } catch {
      setStatus(navigator.onLine ? 'failed' : 'offline');
    } finally {
      busy.current = false;
    }
  }, [setTeam]);

  // Sync when joining, every two minutes while the app is in front, when it comes back to the front or online,
  // and soon after a change. A tap still inside its undo window goes once the window has passed.
  const code = team?.code;
  const pendingCount = team?.pending.length ?? 0;
  useEffect(() => {
    if (!code) { setStatus('off'); return; }
    void syncNow();
    const tick = () => { if (document.visibilityState === 'visible') void syncNow(); };
    const timer = setInterval(tick, POLL_MS);
    document.addEventListener('visibilitychange', tick);
    window.addEventListener('online', tick);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick); window.removeEventListener('online', tick); };
  }, [code, syncNow]);
  useEffect(() => {
    if (!code || !pendingCount) return;
    const soon = setTimeout(() => void syncNow(), 1_000);
    const later = setTimeout(() => void syncNow(), UNDO_MS + 500);
    return () => { clearTimeout(soon); clearTimeout(later); };
  }, [code, pendingCount, syncNow]);

  // An old team's long code, for teams started before member keys.
  const join = useCallback((raw: string) => {
    const c = cleanCode(raw);
    if (!isCode(c)) return false;
    setTeam(() => ({ code: c, me: localMe, stored: [], pending: [], undoable: [] }));
    return true;
  }, [setTeam, localMe]);

  const member = useCallback((m: { code: string; key?: string; personId?: string; role?: Role }) => {
    setRefused(0);
    setTeam(() => ({ code: m.code, me: m.personId ?? localMe, ...(m.key ? { key: m.key, person: m.personId, role: m.role } : {}), stored: [], pending: [], undoable: [] }));
  }, [setTeam, localMe]);

  // The phone that starts a team is the person chosen on it at that moment.
  const create = useCallback(async (as?: { personId: string; role: Role }) => {
    const role = as?.role ?? seedState().people.find(p => p.id === localMe)?.role ?? 'owner';
    const r = await fetch('/api/team/new', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ personId: as?.personId ?? localMe, role }) });
    if (!r.ok) throw new Error(`team ${r.status}`);
    const m = (await r.json()) as { code: string; key?: string; personId?: string; role?: Role };
    member(m);
    return m.code;
  }, [member, localMe]);

  const joinInvite = useCallback(async (invite: string): Promise<'ok' | 'unknown' | 'busy' | 'offline'> => {
    try {
      const r = await fetch(`/api/invite/${cleanCode(invite)}`, { method: 'POST' });
      if (r.status === 429) return 'busy';
      if (!r.ok) return 'unknown';
      member((await r.json()) as { code: string; key?: string; personId?: string; role?: Role });
      return 'ok';
    } catch { return 'offline'; }
  }, [member]);

  const joinLink = useCallback(async (code: string, secret: string, role: Role): Promise<'ok' | 'unknown' | 'busy' | 'offline'> => {
    try {
      const r = await fetch(`/api/link/${code}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ secret, role }) });
      if (r.status === 429) return 'busy';
      if (!r.ok) return 'unknown';
      member((await r.json()) as { code: string; key?: string; personId?: string; role?: Role });
      return 'ok';
    } catch { return 'offline'; }
  }, [member]);

  const invite = useCallback(async (who: { personId: string; role: Role }) => {
    const t = latest.current;
    if (!t) throw new Error('no team');
    const r = await fetch(`/api/team/${t.code}/invite`, { method: 'POST', headers: { 'content-type': 'application/json', ...keyHeader(t) }, body: JSON.stringify(who) });
    if (!r.ok) throw new Error(`invite ${r.status}`);
    const j = (await r.json()) as { invite: string; expires: string };
    return { code: j.invite, expires: j.expires };
  }, []);

  const leave = useCallback(() => setTeam(() => null), [setTeam]);

  // A link with ?invite=ABCD (from the QR code) joins once; an old ?team=CODE link too. Then it leaves the address bar.
  useEffect(() => {
    const url = new URL(location.href);
    const inv = url.searchParams.get('invite');
    const c = url.searchParams.get('team');
    if (!inv && !c) return;
    url.searchParams.delete('invite');
    url.searchParams.delete('team');
    history.replaceState(null, '', url.toString());
    if (inv) void joinInvite(inv);
    else if (c && isCode(cleanCode(c)) && latest.current?.code !== cleanCode(c)) join(c);
  }, [join, joinInvite]);

  return {
    code: team?.code ?? null, status, lastOk, pending: pendingCount, role: team?.key ? team.role ?? null : null, person: team?.key ? team.person ?? null : null, refused,
    headers: team ? keyHeader(team) : {}, join, joinInvite, joinLink, invite, create, leave, syncNow,
  };
}
