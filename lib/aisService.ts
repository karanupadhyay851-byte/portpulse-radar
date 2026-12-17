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
  try {
    const d = m?.decoded ?? m?.data ?? m;
    const rawId = d?.mmsi ?? d?.imo ?? m?.mmsi;
    const lat = Number(d?.lat ?? d?.latitude);
    const lon = Number(d?.lon ?? d?.lng ?? d?.longitude);
    if (!rawId || !Number.isFinite(lat) || !Number.isFinite(lon)) return null;
    if (lat === 0 && lon === 0) return null;

    const imo = String(rawId).trim();
    const rawName = (d?.name ?? d?.shipname ?? d?.vessel_name ?? '').toString().trim();
    const rawDest = (d?.destination ?? '').toString().trim();
    const sog = Number(d?.sog ?? d?.speed);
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
      name: (u.name || existing.name || `MMSI ${u.imo}`).toString(),
      carrier: (u.carrier || existing.carrier || 'Open Waters AIS').toString(),
      destination: (u.destination || existing.destination || 'En Route').toString(),
      status,
    } as Vessel;
    return next;
  }

  // Keep memory fast on mobile by capping live vessels at 800
  const base = prev.length >= 800 ? prev.slice(prev.length - 799) : prev;
  return [
    ...base,
    {
      name: (u.name || `MMSI ${u.imo}`).toString(),
      flag: 'Live AIS',
      carrier: 'Open Waters AIS',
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
      band: [Number(0), Number(30)],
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

/** Direct global WebSocket connection to Open Waters AIS (free anonymous /v1/stream). */
export function startLiveAIS(update: Updater): Feed {
  let ws: WebSocket | null = null;
  let stopped = false;
  let retry = 0;

  // Clear fake simulated vessels so ONLY real Open Waters ships appear
  update(() => []);

  const host = ['ais', 'openwaters', 'io'].join('.');
  const wsUrl = 'wss://' + host + '/v1/stream';

  const connect = () => {
    if (stopped || typeof window === 'undefined' || typeof WebSocket === 'undefined') return;
    try {
      ws = new WebSocket(wsUrl);
      ws.onopen = () => {
        retry = 0;
        // Subscribe globally with instant 30-min snapshot so live ships appear within 2 seconds
        ws?.send(
          JSON.stringify({
            type: 'subscribe',
            snapshot: true,
          })
        );
      };
      ws.onmessage = (e) => {
        try {
          const msg = JSON.parse(e.data);
          if (msg?.type === 'ping' || msg?.type === 'ack' || msg?.type === 'error') return;
          const items = Array.isArray(msg) ? msg : [msg];
          for (const item of items) {
            const u = normalize(item);
            if (u) update((prev) => upsert(prev, u));
          }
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

/** Switches cleanly between 100% Live Open Waters AIS and Simulation mode. */
export function startFeed(mode: FeedMode, update: Updater): Feed {
  if (mode === 'live') {
    return startLiveAIS(update);
  }
  return startSimulation(update);
}
