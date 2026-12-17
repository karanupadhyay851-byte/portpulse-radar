import { tick } from './simulation';
import type { Vessel } from './types';

export type FeedMode = 'sim' | 'live';
export type Updater = (fn: (prev: Vessel[]) => Vessel[]) => void;
export interface Feed { stop: () => void }

export const LIVE_CONFIGURED = true;

export function startSimulation(update: Updater, intervalMs = 2000): Feed {
  const id = setInterval(() => update(tick), intervalMs);
  return { stop: () => clearInterval(id) };
}

export function normalize(m: any): (Partial<Vessel> & { imo: string }) | null {
  try {
    const geom = m?.geometry?.coordinates;
    const d = m?.properties ?? m?.decoded ?? m?.data ?? m?.position ?? m;
    const rawId = d?.mmsi ?? d?.imo ?? m?.mmsi ?? m?.id;
    const lat = Number(Array.isArray(geom) ? geom[1] : (d?.lat ?? d?.latitude ?? m?.lat));
    const lon = Number(Array.isArray(geom) ? geom[0] : (d?.lon ?? d?.lng ?? d?.longitude ?? m?.lon ?? m?.lng));
    if (!rawId || !Number.isFinite(lat) || !Number.isFinite(lon)) return null;
    if (lat === 0 && lon === 0) return null;

    const imo = String(rawId).trim();
    const rawName = (d?.name ?? d?.shipname ?? d?.vessel_name ?? m?.name ?? '').toString().trim();
    const rawDest = (d?.destination ?? m?.destination ?? '').toString().trim();
    const sog = Number(d?.sog ?? d?.speed ?? m?.sog);
    const cog = Number(d?.cog ?? d?.heading ?? m?.cog);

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

  const base = prev.length >= 1000 ? prev.slice(prev.length - 999) : prev;
  const defaultBand: [number, number] = [Number(0), Number(30)];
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
      band: defaultBand,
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

// 5 port regions within Open Waters' free 10x10 degree limit
const PORT_BOXES = [
  '51.5,3.5,52.5,5.0',     // Rotterdam & North Sea (very high live coverage)
  '1.0,103.5,1.6,104.3',   // Singapore Strait
  '58.5,9.5,60.5,11.5',    // Oslo / Nordic Coastal Feed (24/7 government AIS)
  '24.5,54.5,26.0,56.5',   // Jebel Ali / Strait of Hormuz
  '18.5,72.0,23.2,73.5',   // Mundra & JNPT Corridor
];

export function startLiveAIS(update: Updater): Feed {
  let ws: WebSocket | null = null;
  let stopped = false;
  let retry = 0;

  update(() => []);

  const host = ['ais', 'openwaters', 'io'].join('.');
  const baseHttp = 'https://' + host + '/v1/vessels';
  const wsUrl = 'wss://' + host + '/v1/stream';

  const ingest = (payload: any) => {
    const list = Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.features)
      ? payload.features
      : Array.isArray(payload?.vessels)
      ? payload.vessels
      : Array.isArray(payload?.data)
      ? payload.data
      : [payload];

    const updates: (Partial<Vessel> & { imo: string })[] = [];
    for (const item of list) {
      const u = normalize(item);
      if (u) updates.push(u);
    }
    if (updates.length > 0) {
      update((prev) => {
        let next = prev;
        for (const u of updates) next = upsert(next, u);
        return next;
      });
    }
  };

  // 1. Fetch instant GeoJSON snapshots for all 5 port boxes using Open Waters' documented ?bbox= syntax
  const pullSnapshots = async () => {
    for (const box of PORT_BOXES) {
      if (stopped) return;
      try {
        const res = await fetch(`${baseHttp}?bbox=${box}&max_age=60m`);
        if (res.ok) ingest(await res.json());
      } catch {}
    }
  };
  pullSnapshots();
  const pollId = setInterval(pullSnapshots, 20000);

  // 2. Live WebSocket stream with valid ~2x2 degree port bounding boxes
  const connect = () => {
    if (stopped || typeof window === 'undefined' || typeof WebSocket === 'undefined') return;
    try {
      ws = new WebSocket(wsUrl);
      ws.onopen = () => {
        retry = 0;
        ws?.send(
          JSON.stringify({
            type: 'subscribe',
            bbox: [
              [51.5, 3.5, 52.5, 5.0],
              [1.0, 103.5, 1.6, 104.3],
              [58.5, 9.5, 60.5, 11.5],
              [24.5, 54.5, 26.0, 56.5],
              [18.5, 72.0, 23.2, 73.5],
            ],
            snapshot: true,
          })
        );
      };
      ws.onmessage = (e) => {
        try {
          const msg = JSON.parse(e.data);
          if (msg?.type === 'ping' || msg?.type === 'ack' || msg?.type === 'error') return;
          ingest(msg);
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
      clearInterval(pollId);
      try { ws?.close(); } catch {}
    },
  };
}

export function startFeed(mode: FeedMode, update: Updater): Feed {
  if (mode === 'live') {
    return startLiveAIS(update);
  }
  return startSimulation(update);
}
