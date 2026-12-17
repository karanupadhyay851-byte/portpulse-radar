'use client';
import { TrendingDown, TrendingUp, X } from 'lucide-react';
import type { PortStat } from '@/lib/types';

const tone = (n: number) => (n >= 75 ? 'bg-red-500' : n >= 50 ? 'bg-amber-500' : 'bg-emerald-500');

export default function PortPanel({ ports, activeId, onPick, onClear }: { ports: PortStat[]; activeId: string | null; onPick: (p: PortStat) => void; onClear: () => void }) {
  return (
    <aside className="absolute left-4 top-32 z-10 w-72 rounded-xl border border-ink-700 bg-ink-900/90 p-3 shadow-2xl backdrop-blur max-md:hidden">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-sm font-semibold">Port congestion index</h2>
        {activeId && <button onClick={onClear} className="flex items-center gap-1 rounded bg-ink-700 px-2 py-0.5 text-xs hover:bg-ink-800"><X className="h-3 w-3" />Clear filter</button>}
      </div>
      <ul className="space-y-2">
        {ports.map((p) => (
          <li key={p.id}>
            <button onClick={() => onPick(p)} className={`w-full rounded-lg border p-2.5 text-left transition hover:border-cyan-500 ${activeId === p.id ? 'border-cyan-500 bg-ink-800' : 'border-ink-700 bg-ink-950/50'}`}>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">{p.label}</span>
                <span className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${p.trend >= 0 ? 'bg-red-500/15 text-red-400' : 'bg-emerald-500/15 text-emerald-400'}`}>
                  {p.trend >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}{p.trend >= 0 ? '+' : ''}{p.trend}% 7d
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded bg-ink-700"><div className={`h-full ${tone(p.congestion)} transition-all duration-700`} style={{ width: `${p.congestion}%` }} /></div>
              <div className="mt-1.5 flex justify-between text-xs text-slate-400">
                <span><b className="text-slate-100">{p.congestion}%</b> congested</span>
                <span>{p.anchored} anchored</span>
                <span>{p.avgWait} h avg wait</span>
              </div>
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex gap-3 border-t border-ink-700 pt-2 text-xs text-slate-400">
        <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-emerald-500" />Over 10 kn</span>
        <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-amber-500" />2 to 10 kn</span>
        <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-red-500" />Anchored</span>
      </div>
    </aside>
  );
}
