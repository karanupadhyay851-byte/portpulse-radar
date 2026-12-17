import { tick } from './simulation';
import type { Vessel } from './types';

export type FeedMode = 'sim' | 'live';
export type Updater = (fn: (prev: Vessel[]) => Vessel[]) => void;
export interface Feed { stop: () => void }

const KEY = process.env.NEXT_PUBLIC_OPENWATERS_KEY;
export const LIVE_CONFIGURED = Boolean(KEY);

/** Simulation engine: moves every vessel on a 2 second cadence. */
export function startSimulation(update: Updater, intervalMs = 2000): Feed {
  const id = setInterval(() => update(tick), intervalMs);
  return { stop: () => clearInterval(id) };
}

/** Map one raw AIS message to a partial vessel update. ADJUST field names to the Open Waters schema. */
export function normalize(m: any): (Partial<Vessel> & { imo: string }) | null {
  if (!m?.imo || typeof m.lat !== 'number' || typeof m.lon !== 'number') return null;
  return { imo: String(m.imo), name: m.name, lat: m.lat, lng: m.lon, speed: m.sog ?? 0, heading: m.cog ?? m.heading ?? 0, destination: m.destination };
}

/** Merge a live update into the list; unknown vessels are added with safe defaults. */
export function upsert(prev: Vessel[], u: Partial<Vessel> & { imo: string }): Vessel[] {
  const i = prev.findIndex((v) => v.imo === u.imo);
  const speed = u.speed ?? 0;
  const status = speed < 1 ? 'anchored' : speed > 10 ? 'moving' : 'slow';
  if (i >= 0) { const next = prev.slice(); next[i] = { ...prev[i], ...u, status } as Vessel; return next; }
  return [...prev, { name: `Vessel ${u.imo}`, flag: 'Unknown', carrier: 'Unknown', teu: 0, draught: 0, origin: '-', destination: '-', progress: 0, etaOriginal: Date.now(), delayDays: 0,
    route: -1, rev: false, t: 0, band: [0, 30], anchoredHrs: 0, lng: 0, lat: 0, heading: 0, ...u, speed, status } as Vessel];
}

/*
 * LIVE AIS: uncomment, add NEXT_PUBLIC_OPENWATERS_KEY to .env.local, then restart `npm run dev`.
 *
 * export function startLiveAIS(update: Updater): Feed {
 *   let ws: WebSocket | null = null, stopped = false, retry = 0;
 *   const connect = () => {
 *     ws = new WebSocket(`wss://api.openwaters.io/ais?api_key=${KEY}`);
 *     ws.onopen = () => { retry = 0; // ws.send(JSON.stringify({ action: 'subscribe', vesselTypes: ['cargo'] })); };
 *     ws.onmessage = (e) => { const u = normalize(JSON.parse(e.data)); if (u) update((prev) => upsert(prev, u)); };
 *     ws.onclose = () => { if (!stopped) setTimeout(connect, Math.min(30000, 1000 * 2 ** retry++)); };
 *   };
 *   connect();
 *   return { stop: () => { stopped = true; ws?.close(); } };
 * }
 */

/** The UI only talks to this function. Swap the 'live' branch once startLiveAIS is uncommented. */
export function startFeed(mode: FeedMode, update: Updater): Feed {
  // if (mode === 'live' && LIVE_CONFIGURED) return startLiveAIS(update);
  return startSimulation(update);
}
