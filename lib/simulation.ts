import { CARRIERS, FLAGS, NAMES, PORTS, ROUTES } from './data';
import type { LngLat, PortStat, Status, Vessel } from './types';

const K = 0.0025; // degrees of travel per knot per tick (time-lapsed so motion is visible)
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

// Precompute cumulative lane lengths so we can place a vessel at any fraction of a route.
const GEO = ROUTES.map((r) => {
  const cum = [0];
  for (let i = 1; i < r.pts.length; i++) cum.push(cum[i - 1] + Math.hypot(r.pts[i][0] - r.pts[i - 1][0], r.pts[i][1] - r.pts[i - 1][1]));
  return { cum, len: cum[cum.length - 1] };
});

function pointAt(route: number, f: number): [number, number, number] {
  const { pts } = ROUTES[route]; const { cum, len } = GEO[route];
  const d = clamp(f, 0, 1) * len; let i = 1;
  while (i < cum.length - 1 && cum[i] < d) i++;
  const [a, b] = [pts[i - 1], pts[i]]; const s = (d - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1);
  const heading = (Math.atan2((b[0] - a[0]) * Math.cos((a[1] * Math.PI) / 180), b[1] - a[1]) * 180) / Math.PI;
  return [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, (heading + 360) % 360];
}

function mulberry(seed: number) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export const statusOf = (v: Pick<Vessel, 'speed' | 'anchoredHrs'>): Status =>
  v.speed < 1 && v.anchoredHrs > 24 ? 'anchored' : v.speed > 10 ? 'moving' : 'slow';

export function seedVessels(): Vessel[] {
  const r = mulberry(42); const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const out: Vessel[] = []; let n = 0;
  const base = (): Pick<Vessel, 'imo' | 'name' | 'flag' | 'carrier' | 'teu' | 'draught'> => {
    const carrier = CARRIERS[n % CARRIERS.length];
    return { imo: String(9100000 + Math.floor(r() * 899999)), name: `${carrier} ${NAMES[n++ % NAMES.length]}`, flag: pick(FLAGS), carrier, teu: Math.round((4000 + r() * 20000) / 100) * 100, draught: +(9 + r() * 7.5).toFixed(1) };
  };
  // 5 vessels on each of 6 lanes, mixed directions and speeds
  ROUTES.forEach((rt, route) => {
    for (let k = 0; k < 5; k++) {
      const slow = r() < 0.3; const band: [number, number] = slow ? [3, 9] : [13, 22]; const rv = r() < 0.5; const t = r();
      const speed = band[0] + r() * (band[1] - band[0]); const [lng, lat, h] = pointAt(route, rv ? 1 - t : t);
      out.push({ ...base(), lng, lat, speed, heading: rv ? (h + 180) % 360 : h, origin: rv ? rt.to : rt.from, destination: rv ? rt.from : rt.to, progress: t,
        etaOriginal: Date.now() + (1 - t) * rt.days * 864e5, delayDays: slow ? 1 + Math.floor(r() * 3) : Math.floor(r() * 2), status: statusOf({ speed, anchoredHrs: 0 }), route, rev: rv, t, band, anchoredHrs: 0 });
    }
  });
  // Clusters waiting outside congested ports
  const waiting: Record<string, number> = { Mundra: 5, JNPT: 4, Singapore: 3, 'Jebel Ali': 3, Rotterdam: 2 };
  PORTS.forEach((p) => {
    for (let k = 0; k < waiting[p.name]; k++) {
      const home: LngLat = [p.anchor[0] + (r() - 0.5) * 0.28, p.anchor[1] + (r() - 0.5) * 0.2]; const speed = 0.1 + r() * 0.6; const hrs = 26 + r() * 100;
      out.push({ ...base(), lng: home[0], lat: home[1], speed, heading: r() * 360, origin: pick(PORTS.filter((x) => x.id !== p.id)).name, destination: p.name, progress: 0.98,
        etaOriginal: Date.now() - hrs * 36e5 * 0.5, delayDays: 3 + Math.floor(r() * 7), status: 'anchored', route: -1, rev: false, t: 1, band: [0.05, 0.8], anchoredHrs: hrs, home });
    }
  });
  return out;
}

export function tick(vs: Vessel[]): Vessel[] {
  const now = Date.now();
  return vs.map((v) => {
    const w = Math.random() - 0.5;
    if (v.route < 0) { // swinging at anchor
      const ph = Number(v.imo) % 7;
      return { ...v, lng: v.home![0] + 0.004 * Math.sin(now / 12000 + ph), lat: v.home![1] + 0.004 * Math.cos(now / 15000 + ph), speed: clamp(v.speed + w * 0.1, 0.05, 0.8), heading: (v.heading + 0.4) % 360, anchoredHrs: v.anchoredHrs + 0.01, status: 'anchored' };
    }
    const rt = ROUTES[v.route]; const speed = clamp(v.speed + w * 0.6, v.band[0], v.band[1]);
    let t = v.t + (speed * K) / GEO[v.route].len; let { rev, origin, destination, etaOriginal } = v;
    if (t >= 1) { t -= 1; rev = !rev; [origin, destination] = [destination, origin]; etaOriginal = now + rt.days * 864e5; }
    const [lng, lat, h] = pointAt(v.route, rev ? 1 - t : t);
    return { ...v, lng, lat, speed, t, rev, origin, destination, etaOriginal, progress: t, heading: rev ? (h + 180) % 360 : h, status: statusOf({ speed, anchoredHrs: 0 }) };
  });
}

export function computePorts(vs: Vessel[]): PortStat[] {
  return PORTS.map((p) => {
    const q = vs.filter((v) => v.status === 'anchored' && v.destination === p.name);
    const avg = q.length ? q.reduce((s, v) => s + v.anchoredHrs, 0) / q.length : p.wait;
    return { ...p, anchored: q.length, avgWait: Math.round(avg), congestion: Math.min(99, Math.round(p.base + q.length * 3)) };
  }).sort((a, b) => b.congestion - a.congestion);
}
