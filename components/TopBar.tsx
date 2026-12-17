'use client';
import { Anchor, Radio, Search } from 'lucide-react';
import { CHOKEPOINTS } from '@/lib/data';
import type { FeedMode } from '@/lib/aisService';
import type { PortStat, Vessel } from '@/lib/types';

interface Props { query: string; setQuery: (s: string) => void; vessels: Vessel[]; shown: number; ports: PortStat[]; onJump: (p: PortStat) => void; mode: FeedMode; onToggleMode: () => void }

export default function TopBar({ query, setQuery, vessels, shown, ports, onJump, mode, onToggleMode }: Props) {
  const stats = CHOKEPOINTS.map((c) => {
    const [a, b, x, y] = c.box; const inside = vessels.filter((v) => v.lng >= a && v.lng <= x && v.lat >= b && v.lat <= y);
    return { name: c.name, n: inside.length, slow: inside.filter((v) => v.status !== 'moving').length };
  });
  const items = [...stats, ...stats];
  return (
    <header className="absolute inset-x-0 top-0 z-20 border-b border-ink-700 bg-ink-900/90 backdrop-blur">
      <div className="flex flex-wrap items-center gap-3 px-4 py-2.5">
        <div className="flex items-center gap-2"><Anchor className="h-5 w-5 text-cyan-400" /><span className="text-base font-semibold tracking-tight">PortPulse Radar</span></div>
        <button onClick={onToggleMode} className="flex items-center gap-2 rounded-full border border-ink-700 px-3 py-1 text-xs font-medium hover:bg-ink-800" title="Switch between simulation and live AIS">
          <span className="relative flex h-2 w-2"><span className={`absolute inline-flex h-full w-full animate-ping rounded-full ${mode === 'live' ? 'bg-emerald-400' : 'bg-cyan-400'} opacity-70`} /><span className={`relative inline-flex h-2 w-2 rounded-full ${mode === 'live' ? 'bg-emerald-400' : 'bg-cyan-400'}`} /></span>
          LIVE AIS STREAM <span className="text-slate-400">{mode === 'live' ? 'connected' : 'simulated'}</span>
        </button>
        <label className="relative min-w-[220px] flex-1 md:max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search vessel, IMO, line or destination port" className="w-full rounded-lg border border-ink-700 bg-ink-950 py-2 pl-9 pr-3 text-sm outline-none placeholder:text-slate-500 focus:border-cyan-500" />
        </label>
        <span className="text-xs text-slate-400">{shown} of {vessels.length} vessels</span>
        <nav className="ml-auto flex flex-wrap items-center gap-1.5" aria-label="Jump to port">
          {ports.slice().sort((a, b) => a.name.localeCompare(b.name)).map((p) => (
            <button key={p.id} onClick={() => onJump(p)} className="rounded-md border border-ink-700 px-2.5 py-1 text-xs text-slate-200 hover:border-cyan-500 hover:bg-ink-800">{p.name}</button>
          ))}
        </nav>
      </div>
      <div className="overflow-hidden border-t border-ink-700 bg-ink-950/60 py-1.5 text-xs text-slate-300">
        <div className="ticker-track flex w-max gap-10 whitespace-nowrap px-4" style={{ animation: 'ticker 40s linear infinite' }}>
          {items.map((s, i) => (<span key={i}><b className="font-medium text-slate-100">{s.name}</b> {s.n} vessels in transit, <span className={s.slow ? 'text-amber-400' : 'text-emerald-400'}>{s.slow} slowed</span></span>))}
        </div>
      </div>
    </header>
  );
}
