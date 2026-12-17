export type Status = 'moving' | 'slow' | 'anchored';
export type LngLat = [number, number];
export interface Port { id: string; name: string; label: string; lng: number; lat: number; anchor: LngLat; base: number; trend: number; wait: number }
export interface PortStat extends Port { congestion: number; anchored: number; avgWait: number }
export interface Vessel {
  imo: string; name: string; flag: string; carrier: string; teu: number;
  lng: number; lat: number; speed: number; heading: number; draught: number;
  origin: string; destination: string; progress: number; etaOriginal: number; delayDays: number;
  status: Status; route: number; rev: boolean; t: number; band: [number, number]; anchoredHrs: number; home?: LngLat;
}
