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

interface GlobalPortBox {
  name: string;
  bbox: [number, number, number, number];
}

// Top 25 global container hubs across Asia, Middle East, Europe, Americas & Africa
const GLOBAL_PORTS: GlobalPortBox[] = [
  // South Asia & Indian Ocean
  { name: 'Mundra', bbox: [22.4, 69.2, 23.1, 70.1] },
  { name: 'JNPT', bbox: [18.6, 72.5, 19.3, 73.1] },
  { name: 'Colombo', bbox: [6.7, 79.6, 7.2, 80.1] },

  // East & Southeast Asia
  { name: 'Singapore', bbox: [1.0, 103.5, 1.6, 104.3] },
  { name: 'Port Klang', bbox: [2.7, 101.0, 3.3, 101.6] },
  { name: 'Shanghai', bbox: [30.4, 121.6, 31.6, 122.6] },
  { name: 'Ningbo', bbox: [29.6, 121.7, 30.2, 122.4] },
  { name: 'Hong Kong', bbox: [22.0, 113.8, 22.6, 114.5] },
  { name: 'Busan', bbox: [34.8, 128.8, 35.3, 129.4] },
  { name: 'Tokyo Bay', bbox: [35.1, 139.5, 35.7, 140.2] },

  // Middle East & Red Sea
  { name: 'Jebel Ali', bbox: [24.8, 54.8, 25.4, 55.5] },
  { name: 'Salalah', bbox: [16.7, 53.8, 17.2, 54.3] },
  { name: 'Jeddah', bbox: [21.2, 38.8, 21.8, 39.4] },
  { name: 'Suez / Port Said', bbox: [29.7, 32.1, 31.5, 32.7] },

  // Europe & Mediterranean
  { name: 'Rotterdam', bbox: [51.7, 3.7, 52.3, 4.6] },
  { name: 'Antwerp', bbox: [51.1, 3.9, 51.5, 4.5] },
  { name: 'Hamburg', bbox: [53.4, 9.5, 53.9, 10.2] },
  { name: 'Felixstowe', bbox: [51.8, 1.1, 52.2, 1.6] },
  { name: 'Tangier / Algeciras', bbox: [35.7, -5.9, 36.3, -5.2] },
  { name: 'Piraeus', bbox: [37.7, 23.3, 38.1, 23.8] },

  // Americas
  { name: 'LA / Long Beach', bbox: [33.5, -118.5, 33.9, -118.0] },
  { name: 'New York / Newark', bbox: [40.4, -74.3, 40.8, -73.8] },
  { name: 'Savannah', bbox: [31.8, -81.2, 32.2, -80.7] },
  { name: 'Santos', bbox: [-24.2, -46.5, -23.8, -46.1] },

  // Africa
  { name: 'Durban', bbox: [-30.0, 30.8, -29.7, 31.3] },
];

export function normalize(m: any, fallbackPort?: string): (Partial<Vessel> & { imo: string }) | null {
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
    const rawDest = (d?.destination ?? m?.destination ?? fallbackPort ?? '').toString().trim();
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

  // Cap total live vessels at 2,500 so mobile browsers stay fast and responsive
  const base = prev.length >= 2500 ? prev.slice(prev.length - 2499) : prev;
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

export function startLiveAIS(update: Updater): Feed {
  let ws: WebSocket | null = null;
  let stopped = false;
  let retry = 0;

  update(() => []);

  const host = ['ais', 'openwaters', 'io'].join('.');
  const baseHttp = 'https://' + host + '/v1/vessels';
  const wsUrl = 'wss://' + host + '/v1/stream';

  const ingest = (payload: any, fallbackPort?: string) => {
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
      const u = normalize(item, fallbackPort);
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

  // Fetch snapshots across all 25 global hubs in batches of 5 to stay well under rate limits
  const pullSnapshots = async () => {
    for (let i = 0; i < GLOBAL_PORTS.length; i += 5) {
      if (stopped) return;
      const batch = GLOBAL_PORTS.slice(i, i + 5);
      await Promise.all(
        batch.map(async (port) => {
          try {
            const boxStr = port.bbox.join(',');
            const res = await fetch(`${baseHttp}?bbox=${boxStr}&max_age=60m`);
            if (res.ok) ingest(await res.json(), port.name);
          } catch {}
        })
      );
    }
  };
  pullSnapshots();
  const pollId = setInterval(pullSnapshots, 35000);

  // Live WebSocket stream subscribed to all 25 global port boxes
  const connect = () => {
    if (stopped || typeof window === 'undefined' || typeof WebSocket === 'undefined') return;
    try {
      ws = new WebSocket(wsUrl);
      ws.onopen = () => {
        retry = 0;
        ws?.send(
          JSON.stringify({
            type: 'subscribe',
            bbox: GLOBAL_PORTS.map((p) => p.bbox),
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
