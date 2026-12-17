'use client';
import { useEffect, useMemo, useState } from 'react';
import { LIVE_CONFIGURED, startFeed, type FeedMode } from '@/lib/aisService';
import { computePorts, seedVessels } from '@/lib/simulation';
import type { PortStat, Vessel } from '@/lib/types';
import MapCanvas from './MapCanvas';
import TopBar from './TopBar';
import PortPanel from './PortPanel';
import VesselDrawer from './VesselDrawer';
import AlertModal, { type AlertTarget } from './AlertModal';

export default function RadarApp() {
  const [vessels, setVessels] = useState<Vessel[]>(() => seedVessels());
  const [query, setQuery] = useState('');
  const [portId, setPortId] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [alertFor, setAlertFor] = useState<AlertTarget | null>(null);
  const [mode, setMode] = useState<FeedMode>('live');
  const [fly, setFly] = useState<{ c: [number, number]; z: number; n: number } | null>(null);
  const [note, setNote] = useState('');

  useEffect(() => { const f = startFeed(mode, setVessels); return f.stop; }, [mode]);

  const ports = useMemo(() => computePorts(vessels), [vessels]);
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase(); const port = ports.find((p) => p.id === portId);
    return vessels.filter((v) => (!q || [v.name, v.imo, v.carrier, v.destination].some((s) => String(s ?? '').toLowerCase().includes(q))) && (!port || v.destination === port.name));
  }, [vessels, query, portId, ports]);
  const vessel = vessels.find((v) => v.imo === selected) ?? null;

  const jump = (p: PortStat) => { setPortId(p.id); setFly({ c: [p.lng, p.lat], z: 8, n: Date.now() }); };
  const select = (imo: string | null) => { setSelected(imo); const v = vessels.find((x) => x.imo === imo); if (v) setFly({ c: [v.lng, v.lat], z: 6, n: Date.now() }); };
  const toggleMode = () => {
    if (mode === 'sim' && !LIVE_CONFIGURED) { setNote('Live feed unavailable.'); setTimeout(() => setNote(''), 5000); return; }
    setMode(mode === 'sim' ? 'live' : 'sim');
  };

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-ink-950">
      <MapCanvas vessels={visible} ports={ports} selected={selected} fly={fly} onSelect={select} onPort={jump} />
      <TopBar query={query} setQuery={setQuery} vessels={vessels} shown={visible.length} ports={ports} onJump={jump} mode={mode} onToggleMode={toggleMode} />
      <PortPanel ports={ports} activeId={portId} onPick={jump} onClear={() => { setPortId(null); setFly({ c: [Number(70), Number(18)], z: 3, n: Date.now() }); }} />
      <VesselDrawer vessel={vessel} onClose={() => setSelected(null)} onAlert={(t) => setAlertFor(t)} />
      {alertFor && <AlertModal target={alertFor} onClose={() => setAlertFor(null)} />}
      {note && <div className="absolute bottom-6 left-1/2 -translate-x-1/2 rounded-lg border border-amber-500/40 bg-ink-900/95 px-4 py-2 text-sm text-amber-200">{note}</div>}
    </main>
  );
}

