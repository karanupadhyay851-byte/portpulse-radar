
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

/** Map one raw Open Waters v1 AIS message to a partial vessel update with guaranteed non-null strings. */
export function normalize(m: any): (Partial<Vessel> & { imo: string }) | null {
  try {
    const d = m?.decoded ?? m?.data ?? m;
    const rawId = d?.imo ?? d?.mmsi ?? m?.mmsi;
    const lat = Number(d?.lat ?? d?.latitude);
    const lon = Number(d?.lon ?? d?.lng ?? d?.longitude);
    if (!rawId || !Number.isFinite(lat) || !Number.isFinite(lon)) return null;

    const imo = String(rawId).trim();
    const rawName = (d?.name ?? d?.shipname ?? '').toString().trim();
    const rawDest = (d?.destination ?? '').toString().trim();
    const sog = Number(d?.sog);
    const cog = Number(d?.cog ?? d?.heading);

    return {
      imo,
      ...(rawName ? { name: rawName } : {}),
      lat,
      lng: lon,
      speed: Number.isFinite(sog) ? sog : 0,
      heading: Number.isFinite(cog) ? cog : 0,
      ...(rawDest ? { destination: rawDest } : {}),
    };
  } catch {
    return null;
  }
}

/** Merge a live update into the list; unknown vessels are added with safe string defaults. */
export function upsert(prev: Vessel[], u: Partial<Vessel> & { imo: string }): Vessel[] {
  const i = prev.findIndex((v) => v.imo === u.imo);
  const speed = typeof u.speed === 'number' ? u.speed : 0;
  const status = speed < 1 ? 'anchored' : speed > 10 ? 'moving' : 'slow';

  if (i >= 0) {
    const existing = prev[i];
    const next = prev.slice();
    next[i] = {
      ...existing,
      ...u,
      name: (u.name || existing.name || `AIS Vessel ${u.imo}`).toString(),
      carrier: (u.carrier || existing.carrier || 'Live Feed').toString(),
      destination: (u.destination || existing.destination || 'En Route').toString(),
      status,
    } as Vessel;
    return next;
  }

  return [
    ...prev,
    {
      name: (u.name || `AIS Vessel ${u.imo}`).toString(),
      flag: 'Live AIS',
      carrier: 'Live Feed',
      teu: 8500,
      draught: 12.5,
      origin: 'Live AIS',
      destination: (u.destination || 'En Route').toString(),
      progress: 50,
      etaOriginal: Date.now() + 86400000,
      delayDays: speed < 1 ? 1.5 : 0,
      route: -1,
      rev: false,
      t: 0,
      band:,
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
    if (stopped || typeof window === 'undefined' || typeof WebSocket === 'undefined') return;
    try {
      ws = new WebSocket('wss://ais.openwaters.io/v1/stream');
      ws.onopen = () => {
        retry = 0;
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
      ws.onerror = () => {
        try { ws?.close(); } catch {}
      };
    } catch {}
  };

  connect();
  return {
    stop: () => {
      stopped = true;
      try { ws?.close(); } catch {}
    },
  };
}

/** Supports both Sim mode and Live AIS mode from the TopBar toggle. */
export function startFeed(mode: FeedMode, update: Updater): Feed {
  const sim = startSimulation(update);
  if (mode === 'live') {
    const live = startLiveAIS(update);
    return {
      stop: () => {
        live.stop();
        sim.stop();
      },
    };
  }
  return sim;
}
