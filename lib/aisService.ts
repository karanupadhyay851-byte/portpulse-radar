import { PORTS } from './data';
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

interface SeaZone {
  name: string;
  bbox: [number, number, number, number];
}

// Automatically includes all 46 ports across India, USA, Asia, Arabia, Europe, Australia & New Zealand
// plus major open-water shipping corridors
const SEA_ZONES: SeaZone[] = [
  ...PORTS.map((p) => ({
    name: p.name,
    bbox: [
      Number((p.lat - 0.45).toFixed(2)),
      Number((p.lng - 0.55).toFixed(2)),
      Number((p.lat + 0.45).toFixed(2)),
      Number((p.lng + 0.55).toFixed(2)),
    ] as [number, number, number, number],
  })),
  { name: 'English Channel & North Sea', bbox: [49.5, -4.5, 55.5, 5.5] },
  { name: 'Strait of Malacca & Andaman', bbox: [0.8, 98.5, 6.5, 104.5] },
  { name: 'East China Sea & Korea Strait', bbox: [29.5, 121.0, 36.0, 130.0] },
  { name: 'US East Coast Atlantic Lane', bbox: [31.5, -81.5, 41.5, -71.5] },
  { name: 'US West Coast Pacific Lane', bbox: [32.5, -123.5, 38.5, -117.0] },
  { name: 'Tasman & Bass Strait Lane', bbox: [-38.5, 144.0, -33.2, 154.0] },
];

const getOpenWatersBase = () => 'https://' + ['ais', 'openwaters', 'io'].join('.') + '/v1/vessels';

function stepLiveVessels(prev: Vessel[], dtSec = 2): Vessel[] {
  let changed = false;
  const next = prev.map((v) => {
    if (v.speed <= 1 || !Number.isFinite(v.lat) || !Number.isFinite(v.lng)) return v;
    changed = true;
    const rad = ((v.heading || 0) * Math.PI) / 180;
    const distDeg = ((v.speed * 1.852) / 3600) * dtSec / 111.32;
    const dLat = Math.cos(rad) * distDeg;
    const cosLat = Math.max(0.2, Math.cos((v.lat * Math.PI) / 180));
    const dLng = (Math.sin(rad) * distDeg) / cosLat;
    return { ...v, lat: v.lat + dLat, lng: v.lng + dLng };
  });
  return changed ? next : prev;
}

export function normalize(m: any, fallbackZone?: string): (Partial<Vessel> & { imo: string }) | null {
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
    const rawDest = (d?.destination ?? m?.destination ?? fallbackZone ?? '').toString().trim();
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
      destination: (u.destination || existing.destination || 'Open Sea Transit').toString(),
      status,
    } as Vessel;
    return next;
  }

  const base = prev.length >= 4500 ? prev.slice(prev.length - 4499) : prev;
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
      destination: (u.destination || 'Open Sea Transit').toString(),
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

function parseList(payload: any): any[] {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.features)) return payload.features;
  if (Array.isArray(payload?.vessels)) return payload.vessels;
  if (Array.isArray(payload?.data)) return payload.data;
  return payload ? [payload] : [];
}

export async function fetchVesselsInBounds(
  minLat: number,
  minLon: number,
  maxLat: number,
  maxLon: number,
  update: Updater
): Promise<number> {
  const cLat = (minLat + maxLat) / 2;
  const cLon = (minLon + maxLon) / 2;
  const halfLat = Math.min(4.5, Math.abs(maxLat - minLat) / 2);
  const halfLon = Math.min(4.5, Math.abs(maxLon - minLon) / 2);
  const box = `${(cLat - halfLat).toFixed(3)},${(cLon - halfLon).toFixed(3)},${(cLat + halfLat).toFixed(3)},${(cLon + halfLon).toFixed(3)}`;

  try {
    const res = await fetch(`${getOpenWatersBase()}?bbox=${box}&max_age=60m`);
    if (!res.ok) return 0;
    const list = parseList(await res.json());
    const updates: (Partial<Vessel> & { imo: string })[] = [];
    for (const item of list) {
      const u = normalize(item, 'Regional Port');
      if (u) updates.push(u);
    }
    if (updates.length > 0) {
      update((prev) => {
        let next = prev;
        for (const u of updates) next = upsert(next, u);
        return next;
      });
    }
    return updates.length;
  } catch {
    return 0;
  }
}

export async function findVesselById(rawQuery: string, update: Updater): Promise<Vessel | null> {
  const digits = rawQuery.replace(/\D/g, '');
  if (digits.length < 6) return null;
  const base = getOpenWatersBase();

  for (const param of ['mmsi', 'imo']) {
    try {
      const res = await fetch(`${base}?${param}=${digits}&max_age=24h`);
      if (!res.ok) continue;
      const list = parseList(await res.json());
      for (const item of list) {
        const u = normalize(item);
        if (u) {
          let found: Vessel | null = null;
          update((prev) => {
            const next = upsert(prev, u);
            found = next.find((v) => v.imo === u.imo) ?? null;
            return next;
          });
          if (found) return found;
        }
      }
    } catch {}
  }
  return null;
}

export function startLiveAIS(update: Updater): Feed {
  let ws: WebSocket | null = null;
  let stopped = false;
  let retry = 0;

  update(() => []);

  const baseHttp = getOpenWatersBase();
  const wsUrl = 'wss://' + ['ais', 'openwaters', 'io'].join('.') + '/v1/stream';

  const ingest = (payload: any, fallbackZone?: string) => {
    const list = parseList(payload);
    const updates: (Partial<Vessel> & { imo: string })[] = [];
    for (const item of list) {
      const u = normalize(item, fallbackZone);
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

  const glideId = setInterval(() => {
    if (!stopped) update((prev) => stepLiveVessels(prev, 2));
  }, 2000);

  const pullSnapshots = async () => {
    for (let i = 0; i < SEA_ZONES.length; i += 3) {
      if (stopped) return;
      const batch = SEA_ZONES.slice(i, i + 3);
      await Promise.all(
        batch.map(async (zone) => {
          try {
            const boxStr = zone.bbox.join(',');
            const res = await fetch(`${baseHttp}?bbox=${boxStr}&max_age=60m`);
            if (res.ok) ingest(await res.json(), zone.name);
          } catch {}
        })
      );
      await new Promise((r) => setTimeout(r, 450));
    }
  };
  pullSnapshots();
  const pollId = setInterval(pullSnapshots, 55000);

  const connect = () => {
    if (stopped || typeof window === 'undefined' || typeof WebSocket === 'undefined') return;
    try {
      ws = new WebSocket(wsUrl);
      ws.onopen = () => {
        retry = 0;
        ws?.send(
          JSON.stringify({
            type: 'subscribe',
            bbox: SEA_ZONES.slice(0, 25).map((z) => z.bbox),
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
      clearInterval(glideId);
      clearInterval(pollId);
      try { ws?.close(); } catch {}
    },
  };
}

export function startFeed(mode: FeedMode, update: Updater): Feed {
  if (mode === 'live') return startLiveAIS(update);
  return startSimulation(update);
}
