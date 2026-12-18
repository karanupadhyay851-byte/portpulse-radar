'use client';
import { Anchor, Bell, Box, Compass, ExternalLink, Gauge, MapPin, Navigation, Ship, X } from 'lucide-react';
import type { AlertTarget } from './AlertModal';
import type { Vessel } from '@/lib/types';

interface Props {
  vessel: Vessel | null;
  onClose: () => void;
  onAlert: (t: AlertTarget) => void;
}

export default function VesselDrawer({ vessel, onClose, onAlert }: Props) {
  if (!vessel) return null;

  const isAnchored = vessel.status === 'anchored';
  const isSlow = vessel.status === 'slow';
  const statusLabel = isAnchored ? 'ANCHORED / PORT QUEUE' : isSlow ? 'SLOW STEAMING' : 'UNDERWAY ON SCHEDULE';
  const badgeColor = isAnchored
    ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
    : isSlow
    ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
    : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300';

  const maxTeu = vessel.teu && vessel.teu > 0 ? vessel.teu : 8500;
  const loadFactor = vessel.draught >= 13.5 ? 0.91 : vessel.draught >= 11 ? 0.82 : 0.74;
  const containersOnboard = Math.round(maxTeu * loadFactor);
  const loadPct = Math.round(loadFactor * 100);

  const currentStage = isAnchored ? 3 : 2;
  const stages = [
    { step: 1, label: 'Departed' },
    { step: 2, label: 'In Transit' },
    { step: 3, label: 'Anchorage' },
    { step: 4, label: 'Berthed' },
  ];

  const mtHost = ['www', 'marinetraffic', 'com'].join('.');
  const photoSearchUrl = `https://${mtHost}/en/ais/details/ships/mmsi:${encodeURIComponent(vessel.imo)}`;

  return (
    <aside className="absolute bottom-0 right-0 top-[106px] z-30 flex w-full max-w-md flex-col overflow-y-auto border-l border-ink-700 bg-ink-900/95 shadow-2xl backdrop-blur">
      <div className="relative overflow-hidden border-b border-ink-700 bg-gradient-to-br from-[#081b33] via-[#0b2747] to-[#06101f] p-4">
        <button onClick={onClose} aria-label="Close vessel details" className="absolute right-3 top-3 z-10 rounded-full border border-white/15 bg-ink-950/70 p-1.5 text-slate-300 hover:bg-ink-800 hover:text-white">
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-4">
          <div className="relative flex h-20 w-24 shrink-0 items-center justify-center rounded-xl border border-cyan-400/25 bg-[#051224]/90 shadow-inner">
            <div className="absolute inset-2 animate-ping rounded-full border border-cyan-400/20" />
            <div className="transition-transform duration-500" style={{ transform: `rotate(${vessel.heading || 0}deg)` }}>
              <Navigation className={`h-9 w-9 ${isAnchored ? 'text-rose-400' : isSlow ? 'text-amber-400' : 'text-emerald-400'}`} />
            </div>
            <span className="absolute bottom-1 right-1.5 font-mono text-[10px] text-cyan-300/80">{Math.round(vessel.heading || 0)}&deg;</span>
          </div>

          <div className="min-w-0 flex-1 pr-6">
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-wide ${badgeColor}`}>
              <span className="h-1.5 w-1.5 rounded-full bg-current" />
              {statusLabel}
            </span>
            <h2 className="mt-1.5 truncate text-lg font-bold text-white">{vessel.name}</h2>
            <p className="text-xs text-slate-300">MMSI / IMO: <span className="font-mono text-cyan-300">{vessel.imo}</span> &bull; {vessel.carrier}</p>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between rounded-lg border border-white/10 bg-ink-950/60 px-3 py-2 text-xs">
          <span className="flex items-center gap-1.5 text-slate-300">
            <Ship className="h-3.5 w-3.5 text-cyan-400" />
            Container Ship &bull; {maxTeu.toLocaleString()} TEU Max
          </span>
          <a href={photoSearchUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-cyan-300 hover:text-cyan-200">
            Real Ship Photos <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      <div className="border-b border-ink-700 bg-ink-950/40 p-4">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
            <Box className="h-4 w-4 text-cyan-400" />
            Containers Onboard (Est. Load)
          </span>
          <span className="rounded-md bg-cyan-500/15 px-2 py-0.5 font-mono text-xs font-semibold text-cyan-300">{loadPct}% Full</span>
        </div>
        <div className="mt-2 text-2xl font-bold text-white">
          {containersOnboard.toLocaleString()} <span className="text-xs font-normal text-slate-400">/ {maxTeu.toLocaleString()} TEU containers</span>
        </div>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-ink-800">
          <div className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-emerald-400 transition-all duration-500" style={{ width: `${loadPct}%` }} />
        </div>
      </div>

      <div className="border-b border-ink-700 p-4">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-medium text-slate-300">Live Voyage Stage</span>
          <span className="text-slate-400">Destination: <b className="text-slate-100">{vessel.destination || 'En Route'}</b></span>
        </div>
        <div className="relative mt-3 flex items-center justify-between">
          <div className="absolute left-4 right-4 top-3 h-0.5 bg-ink-700" />
          <div className="absolute left-4 top-3 h-0.5 bg-cyan-400 transition-all duration-500" style={{ width: `${((currentStage - 1) / (stages.length - 1)) * 88}%` }} />
          {stages.map((s) => {
            const active = s.step <= currentStage;
            const current = s.step === currentStage;
            return (
              <div key={s.step} className="relative z-10 flex flex-col items-center gap-1.5">
                <div className={`flex h-6 w-6 items-center justify-center rounded-full border text-[11px] font-bold ${current ? 'border-cyan-300 bg-cyan-500 text-ink-950 shadow-lg shadow-cyan-500/40' : active ? 'border-cyan-500 bg-ink-900 text-cyan-300' : 'border-ink-700 bg-ink-950 text-slate-500'}`}>
                  {s.step}
                </div>
                <span className={`text-[11px] ${current ? 'font-semibold text-cyan-300' : 'text-slate-400'}`}>{s.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 p-4">
        <div className="rounded-xl border border-ink-700 bg-ink-950/70 p-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-400"><Gauge className="h-3.5 w-3.5 text-cyan-400" /> Speed Over Ground</div>
          <div className="mt-1 text-base font-semibold text-white">{Number(vessel.speed ?? 0).toFixed(1)} <span className="text-xs font-normal text-slate-400">knots</span></div>
        </div>
        <div className="rounded-xl border border-ink-700 bg-ink-950/70 p-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-400"><Compass className="h-3.5 w-3.5 text-cyan-400" /> Course / Heading</div>
          <div className="mt-1 text-base font-semibold text-white">{Math.round(vessel.heading ?? 0)}&deg; <span className="text-xs font-normal text-slate-400">true</span></div>
        </div>
        <div className="rounded-xl border border-ink-700 bg-ink-950/70 p-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-400"><MapPin className="h-3.5 w-3.5 text-cyan-400" /> Live Coordinates</div>
          <div className="mt-1 font-mono text-xs font-medium text-slate-200">{Number(vessel.lat).toFixed(4)}, {Number(vessel.lng).toFixed(4)}</div>
        </div>
        <div className="rounded-xl border border-ink-700 bg-ink-950/70 p-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-400"><Anchor className="h-3.5 w-3.5 text-amber-400" /> Port Delay Risk</div>
          <div className="mt-1 text-sm font-semibold text-amber-300">{isAnchored ? `+${vessel.delayDays || 1.5} days queue` : 'On Schedule'}</div>
        </div>
      </div>

      <div className="mt-auto border-t border-ink-700 p-4">
        <button onClick={() => onAlert({ type: 'vessel', name: `${vessel.name} (${vessel.imo})`, imo: vessel.imo } as any)} className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-4 py-3 text-sm font-semibold text-ink-950 shadow-lg shadow-cyan-500/20 hover:bg-cyan-400">
          <Bell className="h-4 w-4" />
          Set Free Delay & Arrival Alert
        </button>
      </div>
    </aside>
  );
}
