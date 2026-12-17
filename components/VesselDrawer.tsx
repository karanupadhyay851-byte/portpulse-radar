'use client';
import { Bell, MoveRight, Ship, X } from 'lucide-react';
import type { Vessel } from '@/lib/types';
import type { AlertTarget } from './AlertModal';

const fmt = (ts: number) => new Date(ts).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
const DOT = { moving: 'bg-emerald-500', slow: 'bg-amber-500', anchored: 'bg-red-500' };
const LABEL = { moving: 'Moving on schedule', slow: 'Slow steaming', anchored: 'Anchored, congested' };

function Stat({ k, v }: { k: string; v: string }) {
  return (<div className="rounded-lg border border-ink-700 bg-ink-950/50 p-2.5"><div className="text-xs text-slate-400">{k}</div><div className="mt-0.5 text-sm font-semibold tabular-nums">{v}</div></div>);
}

export default function VesselDrawer({ vessel: v, onClose, onAlert }: { vessel: Vessel | null; onClose: () => void; onAlert: (t: AlertTarget) => void }) {
  return (
    <aside className={`absolute bottom-0 right-0 top-[104px] z-20 w-full max-w-[380px] overflow-y-auto border-l border-ink-700 bg-ink-900/95 p-4 shadow-2xl backdrop-blur transition-transform duration-300 scroll-thin ${v ? 'translate-x-0' : 'translate-x-full'}`} aria-hidden={!v}>
      {v && (<>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5"><div className="rounded-lg bg-ink-700 p-2"><Ship className="h-5 w-5 text-cyan-400" /></div>
            <div><h2 className="font-semibold leading-tight">{v.name}</h2><p className="text-xs text-slate-400">IMO {v.imo}</p></div></div>
          <button onClick={onClose} aria-label="Close" className="rounded p-1 text-slate-400 hover:bg-ink-700"><X className="h-4 w-4" /></button>
        </div>
        <div className="mt-3 flex items-center gap-2 text-sm"><i className={`h-2.5 w-2.5 rounded-full ${DOT[v.status]}`} />{LABEL[v.status]}</div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Stat k="Flag" v={v.flag} /><Stat k="Carrier" v={v.carrier} />
          <Stat k="Capacity" v={`${v.teu.toLocaleString()} TEU`} /><Stat k="Draught" v={`${v.draught.toFixed(1)} m`} />
          <Stat k="Speed" v={`${v.speed.toFixed(1)} kn`} /><Stat k="Heading" v={`${Math.round(v.heading)}°`} />
        </div>
        <div className="mt-2"><Stat k="Position" v={`${Math.abs(v.lat).toFixed(3)}°${v.lat >= 0 ? 'N' : 'S'}, ${Math.abs(v.lng).toFixed(3)}°${v.lng >= 0 ? 'E' : 'W'}`} /></div>

        <div className="mt-4 rounded-lg border border-ink-700 bg-ink-950/50 p-3">
          <div className="flex items-center justify-between text-sm font-medium"><span>{v.origin}</span><MoveRight className="h-4 w-4 text-slate-500" /><span>{v.destination}</span></div>
          <div className="mt-2 h-2 overflow-hidden rounded bg-ink-700"><div className="h-full rounded bg-cyan-500 transition-all duration-1000" style={{ width: `${Math.round(v.progress * 100)}%` }} /></div>
          <div className="mt-1 text-right text-xs text-slate-400">{Math.round(v.progress * 100)}% of voyage</div>
          <dl className="mt-2 space-y-1.5 text-sm">
            <div className="flex justify-between"><dt className="text-slate-400">Original ETA</dt><dd>{fmt(v.etaOriginal)}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-400">AI-predicted ETA</dt><dd className={v.delayDays ? 'font-semibold text-red-400' : 'text-emerald-400'}>{fmt(v.etaOriginal + v.delayDays * 864e5)}{v.delayDays ? ` (+${v.delayDays} days)` : ''}</dd></div>
          </dl>
        </div>
        <button onClick={() => onAlert({ kind: 'vessel', name: v.name, port: v.destination })} className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-500 py-2.5 text-sm font-semibold text-ink-950 hover:bg-cyan-400">
          <Bell className="h-4 w-4" />Set free delay alert
        </button>
      </>)}
    </aside>
  );
}
