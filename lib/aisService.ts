import { tick } from './simulation';
import type { Vessel } from './types';

export type FeedMode = 'sim' | 'live';
export type Updater = (fn: (prev: Vessel[]) => Vessel[]) => void;
export interface Feed { stop: () => void }

export const LIVE_CONFIGURED = true;

/** Simulation engine: moves simulated vessels on a 2 second cadence. */
export function startSimulation(update: Updater, intervalMs = 2000): Feed {
  const id = setInterval(() => update(tick), intervalMs);
  return { stop: () => clearInterval(id) };
}

/** Map one raw Open Waters v1 AIS message to a partial vessel update. */
export function normalize(m: any): (Partial<Vessel> & { imo: string }) | null {
  const d = m?.decoded ?? m?.data ?? m;
  const id = d?.imo ?? d?.mmsi ?? m?.mmsi;
  const lat = d?.lat ?? d?.latitude;
  const lon = d?.lon ?? d?.lng ?? d?.longitude;
  if (!id || typeof lat !== 'number' || typeof lon !== 'number') return null;

  const rawName = (d?.name ?? d?.shipname ?? '').toString().trim();
  const rawDest = (d?.destination ?? '').toString().trim();

  return {
    imo: String(id),
    ...(rawName ? { name: rawName } : {}),
    lat,
    lng: lon,
    speed: typeof d?.sog === 'number' ? d.sog : 0,
    heading: typeof d?.cog === 'number' ? d.cog : (typeof d?.heading === 'number' ? d.heading : 0),
    ...(rawDest ? { destination: rawDest } : {}),
  };
}

/** Merge a live update into the list; unknown vessels are added with safe defaults. */
export function upsert(prev: Vessel[], u: Partial<Vessel> & { imo: string }): Vessel[] {
  const i = prev.findIndex((v) => v.imo === u.imo);
  const speed = u.speed ?? 0;
  const status = speed < 1 ? 'anchored' : speed > 10 ? 'moving' : 'slow';
  if (i >= 0) {
    const next = prev.slice();
    next[i] = { ...prev[i], ...u, status } as Vessel;
    return next;
  }
  return [
    ...prev,
    {
      name: `AIS Vessel ${u.imo}`,
      flag: 'Live AIS',
      carrier: 'Live Feed',
      teu: 8500,
      draught: 12.5,
      origin: 'Live AIS',
      destination: u.destination || 'En Route',
      progress: 50,
      etaOriginal: Date.now() + 86400000,
      delayDays: speed < 1 ? 1.5 : 0,
      route: -1,
      rev: false,
      t: 0,
      band: [0, 30],
      anchoredHrs: speed < 1 ? 26 : 0,
      lng: 0,
      lat: 0,
      heading: 0,
      ...u,
      speed,
      status,
    } as Vessel,
  ];
}

/** Live Open Waters AIS WebSocket stream (free anonymous /v1/stream). */
export function startLiveAIS(update: Updater): Feed {
  let ws: WebSocket | null = null;
  let stopped = false;
  let retry = 0;

  const connect = () => {
    try {
      ws = new WebSocket('wss://ais.openwaters.io/v1/stream');
      ws.onopen = () => {
        retry = 0;
        // Subscribe to key maritime hubs + get last 30 mins snapshot immediately
        ws?.send(
          JSON.stringify({
            type: 'subscribe',
            bbox: [
              [1.0, 103.5, 1.5, 104.2],   // Singapore Strait
              [51.8, 3.8, 52.2, 4.6],     // Rotterdam
              [24.8, 54.8, 25.4, 55.4],   // Jebel Ali / Dubai
              [18.8, 72.6, 23.0, 73.2],   // Mundra & JNPT Corridor
            ],
            snapshot: true,
          })
        );
      };
      ws.onmessage = (e) => {
        try {
          const msg = JSON.parse(e.data);
          if (msg?.type === 'ping' || msg?.type === 'ack' || msg?.type === 'error') return;
          const u = normalize(msg);
          if (u) update((prev) => upsert(prev, u));
        } catch {}
      };
      ws.onclose = () => {
        if (!stopped) setTimeout(connect, Math.min(30000, 1000 * 2 ** retry++));
      };
    } catch {}
  };

  connect();
  return {
    stop: () => {
      stopped = true;
      ws?.close();
    },
  };
}

/** Runs live Open Waters AIS stream alongside background vessel movement. */
export function startFeed(mode: FeedMode, update: Updater): Feed {
  const live = startLiveAIS(update);
  const sim = startSimulation(update);
  return {
    stop: () => {
      live.stop();
      sim.stop();
    },
  };
}
