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

const SEA_ZONES = [
  ...PORTS.map((p) => ({
    name: p.name,
    bbox: [Number((p.lat - 0.45).toFixed(2)), Number((p.lng - 0.55).toFixed(2)), Number((p.lat + 0.45).toFixed(2)), Number((p.lng + 0.55).toFixed(2))] as [number, number, number, number],
  })),
  { name: 'English Channel & North Sea', bbox: [49.5, -4.5, 55.5, 5.5] as [number, number, number, number] },
  { name: 'Strait of Malacca', bbox: [0.8, 98.5, 6.5, 104.5] as [number, number, number, number] },
  { name: 'East China Sea', bbox: [29.5, 121.0, 36.0, 130.0] as [number, number, number, number] },
  { name: 'US East Coast Lane', bbox: [31.5, -81.5, 41.5, -71.5] as [number, number, number, number] },
  { name: 'US West Coast Lane', bbox: [32.5, -123.5, 38.5, -117.0] as [number, number, number, number] },
  { name: 'Cape of Good Hope', bbox: [-35.2, 17.8, -33.6, 20.2] as [number, number, number, number] },
  { name: 'Tasman & Bass Strait', bbox: [-38.5, 144.0, -33.2, 154.0] as [number, number, number, number] },
];

const getBase = () => 'https://' + ['ais', 'openwaters', 'io'].join('.') + '/v1/vessels';
const TEU_TIERS = [Number(1850), Number(4800), Number(9200), Number(14500), Number(21400)];

function estimateTeu(d: any, imo: string): number {
  const cap = Number(d?.teu ?? d?.capacity);
  if (Number.isFinite(cap) && cap > 100) return Math.round(cap);
  const len = Number(d?.length ?? ((Number(d?.dimA) || 0) + (Number(d?.dimB) || 0)));
  if (len >= 380) return 21400;
  if (len >= 320) return 14500;
  if (len >= 260) return 9200;
  if (len >= 180) return 4800;
  if (len >= 110) return 1850;
  const h = imo.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  return TEU_TIERS[h % TEU_TIERS.length];
}

function stepLive(prev: Vessel[], dt = 2): Vessel[] {
  let moved = false;
  const next = prev.map((v) => {
    if (v.speed <= 1 || !Number.isFinite(v.lat) || !Number.isFinite(v.lng)) return v;
    moved = true;
    const rad = ((v.heading || 0) * Math.PI) / 180;
    const dist = ((v.speed * 1.852) / 3600) * dt / 111.32;
    return { ...v, lat: v.lat + Math.cos(rad) * dist, lng: v.lng + (Math.sin(rad) * dist) / Math.max(0.2, Math.cos((v.lat * Math.PI) / 180)) };
  });
  return moved ? next : prev;
}

export function normalize(m: any, zone?: string): (Partial<Vessel> & { imo: string }) | null {
  try {
    const g = m?.geometry?.coordinates;
    const d = m?.properties ?? m?.decoded ?? m?.data ?? m?.position ?? m;
    const id = d?.mmsi ?? d?.imo ?? m?.mmsi ?? m?.id;
    const lat = Number(Array.isArray(g) ? g[1] : (d?.lat ?? d?.latitude ?? m?.lat));
    const lon = Number(Array.isArray(g) ? g[0] : (d?.lon ?? d?.lng ?? d?.longitude ?? m?.lon ?? m?.lng));
    if (!id || !Number.isFinite(lat) || !Number.isFinite(lon) || (lat === 0 && lon === 0)) return null;
    const imo = String(id).trim();
    const name = (d?.name ?? d?.shipname ?? d?.vessel_name ?? m?.name ?? '').toString().trim();
    const dest = (d?.destination ?? m?.destination ?? zone ?? '').toString().trim();
    const sog = Number(d?.sog ?? d?.speed ?? m?.sog);
    const cog = Number(d?.cog ?? d?.heading ?? m?.cog);
    const dr = Number(d?.draught ?? d?.draft);
    return { imo, ...(name ? { name } : {}), lat, lng: lon, speed: Number.isFinite(sog) ? sog : 0, heading: Number.isFinite(cog) ? cog : 0, teu: estimateTeu(d, imo), ...(Number.isFinite(dr) && dr > 0 ? { draught: dr } : {}), ...(dest ? { destination: dest } : {}) };
  } catch { return null; }
}

export function upsert(prev: Vessel[], u: Partial<Vessel> & { imo: string }): Vessel[] {
  const i = prev.findIndex((v) => v.imo === u.imo);
  const speed = typeof u.speed === 'number' ? u.speed : 0;
  const status = speed < 1 ? 'anchored' : speed > 10 ? 'moving' : 'slow';
  if (i >= 0) {
    const ex = prev[i]; const next = prev.slice();
    next[i] = { ...ex, ...u, name: (u.name || ex.name || `MMSI ${u.imo}`).toString(), carrier: (u.carrier || ex.carrier || 'Open Waters AIS').toString(), destination: (u.destination || ex.destination || 'Open Sea Transit').toString(), teu: u.teu || ex.teu || 8500, status } as Vessel;
    return next;
  }
  const base = prev.length >= 4500 ? prev.slice(prev.length - 4499) : prev;
  const band: [number, number] = [Number(0), Number(30)];
  return [...base, { name: (u.name || `MMSI ${u.imo}`).toString(), flag: 'Live AIS', carrier: 'Open Waters AIS', teu: u.teu || 8500, draught: u.draught || 12.8, origin: 'Live AIS', destination: (u.destination || 'Open Sea Transit').toString(), progress: 50, etaOriginal: Date.now() + 86400000, delayDays: speed < 1 ? 1.5 : 0, route: -1, rev: false, t: 0, band, anchoredHrs: speed < 1 ? 26 : 0, lng: 0, lat: 0, heading: 0, ...u, speed, status } as Vessel];
}

const parseList = (p: any): any[] => Array.isArray(p) ? p : Array.isArray(p?.features) ? p.features : Array.isArray(p?.vessels) ? p.vessels : Array.isArray(p?.data) ? p.data : p ? [p] : [];

export async function fetchVesselsInBounds(minLat: number, minLon: number, maxLat: number, maxLon: number, update: Updater): Promise<number> {
  const cLat = (minLat + maxLat) / 2, cLon = (minLon + maxLon) / 2;
  const hLat = Math.min(4.5, Math.abs(maxLat - minLat) / 2), hLon = Math.min(4.5, Math.abs(maxLon - minLon) / 2);
  const box = `${(cLat - hLat).toFixed(3)},${(cLon - hLon).toFixed(3)},${(cLat + hLat).toFixed(3)},${(cLon + hLon).toFixed(3)}`;
  try {
    const res = await fetch(`${getBase()}?bbox=${box}&max_age=60m`);
    if (!res.ok) return 0;
    const updates = parseList(await res.json()).map((x) => normalize(x, 'Regional Port')).filter(Boolean) as (Partial<Vessel> & { imo: string })[];
    if (updates.length) update((prev) => updates.reduce((acc, u) => upsert(acc, u), prev));
    return updates.length;
  } catch { return 0; }
}

export async function findVesselById(raw: string, update: Updater): Promise<Vessel | null> {
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 6) return null;
  for (const param of ['mmsi', 'imo']) {
    try {
      const res = await fetch(`${getBase()}?${param}=${digits}&max_age=24h`);
      if (!res.ok) continue;
      for (const item of parseList(await res.json())) {
        const u = normalize(item);
        if (u) {
          let found: Vessel | null = null;
          update((prev) => { const next = upsert(prev, u); found = next.find((v) => v.imo === u.imo) ?? null; return next; });
          if (found) return found;
        }
      }
    } catch {}
  }
  return null;
}

export function startLiveAIS(update: Updater): Feed {
  let ws: WebSocket | null = null, stopped = false, retry = 0;
  update(() => []);
  const wsUrl = 'wss://' + ['ais', 'openwaters', 'io'].join('.') + '/v1/stream';
  const ingest = (payload: any, zone?: string) => {
    const updates = parseList(payload).map((x) => normalize(x, zone)).filter(Boolean) as (Partial<Vessel> & { imo: string })[];
    if (updates.length) update((prev) => updates.reduce((acc, u) => upsert(acc, u), prev));
  };
  const glideId = setInterval(() => { if (!stopped) update((prev) => stepLive(prev, 2)); }, 2000);
  const pull = async () => {
    for (let i = 0; i < SEA_ZONES.length; i += 3) {
      if (stopped) return;
      await Promise.all(SEA_ZONES.slice(i, i + 3).map(async (z) => { try { const r = await fetch(`${getBase()}?bbox=${z.bbox.join(',')}&max_age=60m`); if (r.ok) ingest(await r.json(), z.name); } catch {} }));
      await new Promise((r) => setTimeout(r, 450));
    }
  };
  pull();
  const pollId = setInterval(pull, 60000);
  const connect = () => {
    if (stopped || typeof window === 'undefined' || typeof WebSocket === 'undefined') return;
    try {
      ws = new WebSocket(wsUrl);
      ws.onopen = () => { retry = 0; ws?.send(JSON.stringify({ type: 'subscribe', bbox: SEA_ZONES.slice(0, 25).map((z) => z.bbox), snapshot: true })); };
      ws.onmessage = (e) => { try { const m = JSON.parse(e.data); if (m?.type !== 'ping' && m?.type !== 'ack' && m?.type !== 'error') ingest(m); } catch {} };
      ws.onclose = () => { if (!stopped) setTimeout(connect, Math.min(30000, 1000 * 2 ** retry++)); };
      ws.onerror = () => { try { ws?.close(); } catch {} };
    } catch {}
  };
  connect();
  return { stop: () => { stopped = true; clearInterval(glideId); clearInterval(pollId); try { ws?.close(); } catch {} } };
}

export function startFeed(mode: FeedMode, update: Updater): Feed {
  return mode === 'live' ? startLiveAIS(update) : startSimulation(update);
}
