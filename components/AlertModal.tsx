'use client';
import { useState } from 'react';
import { Check, Mail, MessageCircle, X } from 'lucide-react';

export interface AlertTarget { kind: 'vessel' | 'port'; name: string; port: string }

export default function AlertModal({ target, onClose }: { target: AlertTarget; onClose: () => void }) {
  const [scope, setScope] = useState<'vessel' | 'port'>(target.kind);
  const [channel, setChannel] = useState<'email' | 'whatsapp'>('email');
  const [value, setValue] = useState('');
  const [done, setDone] = useState(false);
  const valid = channel === 'email' ? /^\S+@\S+\.\S+$/.test(value) : /^\+?\d[\d\s-]{7,}$/.test(value);

  const submit = (e: React.FormEvent) => {
    e.preventDefault(); if (!valid) return;
    // TODO: POST to your own API route (e.g. /api/alerts) and store { scope, channel, value, target }.
    console.log('alert subscription', { scope, channel, value, vessel: target.name, port: target.port });
    setDone(true);
  };

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/60 p-4" onClick={onClose} role="dialog" aria-modal="true">
      <div className="w-full max-w-sm rounded-xl border border-ink-700 bg-ink-900 p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between"><h2 className="font-semibold">Free delay alert</h2><button onClick={onClose} aria-label="Close" className="rounded p-1 text-slate-400 hover:bg-ink-700"><X className="h-4 w-4" /></button></div>
        {done ? (
          <div className="py-6 text-center"><Check className="mx-auto h-8 w-8 text-emerald-400" /><p className="mt-2 text-sm">You will be notified when {scope === 'vessel' ? target.name : target.port} is delayed.</p><button onClick={onClose} className="mt-4 rounded-lg bg-ink-700 px-4 py-2 text-sm hover:bg-ink-800">Done</button></div>
        ) : (
          <form onSubmit={submit} className="mt-3 space-y-3">
            <div className="grid grid-cols-2 gap-2 text-sm">
              {([['vessel', target.name], ['port', `${target.port} port`]] as const).map(([k, l]) => (
                <button type="button" key={k} onClick={() => setScope(k)} className={`truncate rounded-lg border px-2 py-2 ${scope === k ? 'border-cyan-500 bg-ink-800' : 'border-ink-700'}`}>{l}</button>))}
            </div>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <button type="button" onClick={() => setChannel('email')} className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 ${channel === 'email' ? 'border-cyan-500 bg-ink-800' : 'border-ink-700'}`}><Mail className="h-4 w-4" />Email</button>
              <button type="button" onClick={() => setChannel('whatsapp')} className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 ${channel === 'whatsapp' ? 'border-cyan-500 bg-ink-800' : 'border-ink-700'}`}><MessageCircle className="h-4 w-4" />WhatsApp</button>
            </div>
            <input value={value} onChange={(e) => setValue(e.target.value)} type={channel === 'email' ? 'email' : 'tel'} placeholder={channel === 'email' ? 'you@company.com' : '+91 98765 43210'} className="w-full rounded-lg border border-ink-700 bg-ink-950 px-3 py-2 text-sm outline-none focus:border-cyan-500" />
            <button disabled={!valid} className="w-full rounded-lg bg-cyan-500 py-2.5 text-sm font-semibold text-ink-950 enabled:hover:bg-cyan-400 disabled:opacity-40">Subscribe</button>
          </form>
        )}
      </div>
    </div>
  );
}
