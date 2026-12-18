'use client';
import { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { ROUTES } from '@/lib/data';
import type { PortStat, Vessel } from '@/lib/types';

const COLORS = { moving: '#10b981', slow: '#f59e0b', anchored: '#ef4444' };
const shipsFC = (vs: Vessel[]) => ({
  type: 'FeatureCollection' as const,
  features: vs.map((v) => ({
    type: 'Feature' as const,
    geometry: { type: 'Point' as const, coordinates: [v.lng, v.lat] },
    properties: { imo: v.imo, heading: v.heading, status: v.status, color: COLORS[v.status] },
  })),
});
const routesFC = {
  type: 'FeatureCollection' as const,
  features: ROUTES.map((r) => ({
    type: 'Feature' as const,
    geometry: { type: 'LineString' as const, coordinates: r.pts },
    properties: {},
  })),
};
const pctColor = (n: number) => (n >= 75 ? '#ef4444' : n >= 50 ? '#f59e0b' : '#10b981');

// 100% Free, Keyless Esri World Ocean Basemap (Real deep-blue ocean bathymetry & coastlines)
const HOST = ['server', 'arcgisonline', 'com'].join('.');
const ESRI_OCEAN_TILE =
  'https://' + HOST + '/ArcGIS/rest/services/Ocean/World_Ocean_Base/MapServer/tile/{z}/{y}/{x}';

const OCEAN_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    'esri-ocean': {
      type: 'raster',
      tiles: [ESRI_OCEAN_TILE],
      tileSize: 256,
      maxzoom: 8,
      attribution: 'Tiles &copy; Esri &mdash; GEBCO, NOAA, National Geographic',
    },
  },
  layers: [
    {
      id: 'ocean-basemap',
      type: 'raster',
      source: 'esri-ocean',
      minzoom: 0,
      maxzoom: 22,
      paint: {
        'raster-brightness-max': 0.55,
        'raster-brightness-min': 0.04,
        'raster-contrast': 0.35,
        'raster-saturation': 0.4,
      },
    },
  ],
};

interface Props {
  vessels: Vessel[];
  ports: PortStat[];
  selected: string | null;
  fly: { c: [number, number]; z: number; n: number } | null;
  onSelect: (imo: string) => void;
  onPort: (p: PortStat) => void;
}

export default function MapCanvas({ vessels, ports, selected, fly, onSelect, onPort }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const sync = useRef<() => void>(() => {});
  const latest = useRef({ vessels, selected, ports, onSelect, onPort });
  latest.current = { vessels, selected, ports, onSelect, onPort };
  const pins = useRef<Record<string, HTMLButtonElement>>({});

  useEffect(() => {
    if (!box.current) return;
    const m = new maplibregl.Map({
      container: box.current,
      style: OCEAN_STYLE,
      center: [Number(68), Number(18)],
      zoom: 3,
      minZoom: 1.5,
      attributionControl: { compact: true },
    });
    map.current = m;
    let raf = 0;
    let ready = false;
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');

    m.on('load', () => {
      if (ready) return;
      const c = document.createElement('canvas');
      c.width = c.height = 48;
      const x = c.getContext('2d')!;
      x.fillStyle = '#fff';
      x.beginPath();
      x.moveTo(24, 4);
      x.lineTo(38, 42);
      x.lineTo(24, 34);
      x.lineTo(10, 42);
      x.closePath();
      x.fill();

      m.addImage('arrow', x.getImageData(0, 0, 48, 48), { sdf: true });
      m.addSource('routes', { type: 'geojson', data: routesFC });
      m.addLayer({
        id: 'routes',
        type: 'line',
        source: 'routes',
        paint: {
          'line-color': '#38bdf8',
          'line-opacity': 0.55,
          'line-width': 1.6,
          'line-dasharray': [Number(2), Number(3)],
        },
      });
      m.addSource('ships', { type: 'geojson', data: shipsFC(latest.current.vessels) });
      m.addLayer({
        id: 'pulse',
        type: 'circle',
        source: 'ships',
        filter: ['==', ['get', 'status'], 'anchored'],
        paint: { 'circle-color': '#ef4444', 'circle-radius': 9, 'circle-opacity': 0.55 },
      });
      m.addLayer({
        id: 'sel',
        type: 'circle',
        source: 'ships',
        filter: ['==', ['get', 'imo'], ''],
        paint: {
          'circle-radius': 15,
          'circle-color': 'rgba(0,0,0,0)',
          'circle-stroke-color': '#fff',
          'circle-stroke-width': 2,
        },
      });
      m.addLayer({
        id: 'ships',
        type: 'symbol',
        source: 'ships',
        layout: {
          'icon-image': 'arrow',
          'icon-size': 0.46,
          'icon-rotate': ['get', 'heading'],
          'icon-rotation-alignment': 'map',
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
        },
        paint: { 'icon-color': ['get', 'color'], 'icon-halo-color': '#060b14', 'icon-halo-width': 1.5 },
      });

      m.on('click', 'ships', (e) => {
        const imo = e.features?.[0]?.properties?.imo;
        if (imo) latest.current.onSelect(String(imo));
      });
      m.on('mouseenter', 'ships', () => (m.getCanvas().style.cursor = 'pointer'));
      m.on('mouseleave', 'ships', () => (m.getCanvas().style.cursor = ''));

      latest.current.ports.forEach((p) => {
        if (pins.current[p.id]) return;
        const b = document.createElement('button');
        b.className =
          'flex items-center gap-1.5 rounded-full border bg-[#0b1320]/90 px-2.5 py-1 text-xs font-medium text-slate-100 shadow-lg backdrop-blur hover:bg-[#1b2a42]';
        b.innerHTML = `<span class="dot h-2 w-2 rounded-full"></span>${p.name}<span class="pct tabular-nums text-slate-400"></span>`;
        b.onclick = () => latest.current.onPort(latest.current.ports.find((x) => x.id === p.id)!);
        pins.current[p.id] = b;
        new maplibregl.Marker({ element: b, anchor: 'bottom', offset: [Number(0), Number(-10)] })
          .setLngLat([p.lng, p.lat])
          .addTo(m);
      });

      sync.current = () => {
        const { vessels: vs, selected: sel, ports: ps } = latest.current;
        const src = m.getSource('ships') as maplibregl.GeoJSONSource | undefined;
        if (src) src.setData(shipsFC(vs));
        if (m.getLayer('sel')) m.setFilter('sel', ['==', ['get', 'imo'], sel ?? '']);
        ps.forEach((p) => {
          const b = pins.current[p.id];
          if (!b) return;
          const col = pctColor(p.congestion);
          b.style.borderColor = col;
          (b.querySelector('.dot') as HTMLElement).style.background = col;
          (b.querySelector('.pct') as HTMLElement).textContent = `${p.congestion}%`;
        });
      };
      ready = true;
      sync.current();

      const loop = (t: number) => {
        const p = (t % 1600) / 1600;
        if (m.getLayer('pulse')) {
          m.setPaintProperty('pulse', 'circle-radius', 6 + p * 14);
          m.setPaintProperty('pulse', 'circle-opacity', 0.55 * (1 - p));
        }
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    });

    return () => {
      cancelAnimationFrame(raf);
      m.remove();
      pins.current = {};
    };
  }, []);

  useEffect(() => {
    sync.current();
  }, [vessels, selected, ports]);

  useEffect(() => {
    if (fly && map.current) {
      map.current.flyTo({ center: fly.c, zoom: fly.z, duration: 1100 });
    }
  }, [fly]);

  return <div ref={box} className="absolute inset-0 h-full w-full bg-[#07192e]" />;
                                                                          }
