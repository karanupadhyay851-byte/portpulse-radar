import type { LngLat, Port } from './types';

export const PORTS: Port[] = [
  { id: 'mundra', name: 'Mundra', label: 'Mundra', lng: 69.72, lat: 22.74, anchor: [69.4, 22.55], base: 62, trend: 18, wait: 41 },
  { id: 'jnpt', name: 'JNPT', label: 'Nhava Sheva (JNPT)', lng: 72.95, lat: 18.95, anchor: [72.7, 18.8], base: 54, trend: 11, wait: 30 },
  { id: 'singapore', name: 'Singapore', label: 'Singapore', lng: 103.82, lat: 1.26, anchor: [104.0, 1.18], base: 48, trend: 6, wait: 22 },
  { id: 'jebelali', name: 'Jebel Ali', label: 'Jebel Ali', lng: 55.03, lat: 25.01, anchor: [54.9, 25.3], base: 41, trend: -4, wait: 17 },
  { id: 'rotterdam', name: 'Rotterdam', label: 'Rotterdam', lng: 4.05, lat: 51.95, anchor: [3.55, 52.0], base: 36, trend: 9, wait: 15 },
];

export const CARRIERS = ['Maersk', 'MSC', 'CMA CGM', 'Hapag-Lloyd'];
export const FLAGS = ['Panama', 'Liberia', 'Marshall Islands', 'Singapore', 'Denmark', 'Germany', 'Malta', 'France'];
export const NAMES = ['Aurora','Zephyr','Orion','Lyra','Vega','Atlas','Nova','Helios','Corsair','Meridian','Sapphire','Cobalt','Falcon','Tundra','Monsoon','Kestrel','Halcyon','Ranger','Polaris','Aegean','Boreas','Cygnus','Delphi','Eclipse','Fortuna','Gemini','Hydra','Iris','Jade','Kronos','Luna','Mistral','Neptune','Onyx','Pegasus','Quasar','Riviera','Sirius','Triton','Umbra','Valiant','Wanderer','Xenon','Yara','Zenith','Aquila'];

type P = LngLat;
const A: P[] = [[103.7,1.3],[102,2.1],[100,3.6],[97,5.3],[92,5.6],[86,5.6],[80.5,5.7]]; // Singapore -> Malacca -> Sri Lanka
const B: P[] = [[80.5,5.7],[75,7],[68,10.5],[60,12.5],[51,12.4],[43.5,12.6]];          // Sri Lanka -> Bab el-Mandeb
const C: P[] = [[43.5,12.6],[41,15.5],[38,20],[35.5,24.5],[33.5,28],[32.6,29.9],[32.35,31.3]]; // Red Sea -> Suez
const D: P[] = [[32.35,31.3],[28,33.5],[20,34.5],[12,36],[5,37.3],[-2,36.4],[-5.6,36],[-9.6,37],[-9.6,42],[-8,44.5],[-4.5,48.3],[-1,49.8],[2,51],[3.8,52]]; // Med -> Rotterdam
const rev = (a: P[]) => a.slice().reverse();

// Simulated sea lanes. Vessels travel each lane in both directions.
export const ROUTES: { from: string; to: string; days: number; pts: P[] }[] = [
  { from: 'Singapore', to: 'Rotterdam', days: 24, pts: [...A, ...B, ...C, ...D] },
  { from: 'JNPT', to: 'Singapore', days: 9, pts: [[72.9,18.9],[72.5,15],[74,9],[77,6.5],...rev(A)] },
  { from: 'Mundra', to: 'Jebel Ali', days: 4, pts: [[69.5,22.6],[66,23],[62,24.5],[58,24.9],[56.9,25.9],[56.4,26.5],[55.6,25.8],[55,25.1]] },
  { from: 'Mundra', to: 'Rotterdam', days: 21, pts: [[69.5,22.6],[67.5,20],[62,15],[55,12.8],[51,12.4],...C,...D] },
  { from: 'Jebel Ali', to: 'Singapore', days: 9, pts: [[55,25.1],[56.4,26.5],[56.9,25.9],[58,24.9],[62,23.5],[67,19],[72,11],[77,6.5],...rev(A)] },
  { from: 'Jebel Ali', to: 'Rotterdam', days: 19, pts: [[55,25.1],[56.4,26.5],[56.9,25.9],[58,24.9],[62,23.5],[60,18],[55,13.5],[51,12.4],...C,...D] },
];

// Bounding boxes [minLng, minLat, maxLng, maxLat] for the live chokepoint ticker.
export const CHOKEPOINTS = [
  { name: 'Suez Canal', box: [31.5, 28, 34, 32] },
  { name: 'Bab el-Mandeb', box: [41, 11.5, 45, 14] },
  { name: 'Strait of Hormuz', box: [55.5, 25.5, 57.5, 27] },
  { name: 'Strait of Malacca', box: [98, 1, 104.5, 5] },
];
