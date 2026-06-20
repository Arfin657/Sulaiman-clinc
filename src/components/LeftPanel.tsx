import React from 'react';
import { ShieldCheck, Fingerprint, LockKeyhole, RefreshCcw, ActivitySquare, Cross } from 'lucide-react';
import type { Theme } from '../types';

interface LeftPanelProps {
  theme: Theme;
}

export function LeftPanel({ theme }: LeftPanelProps) {
  const isLight = theme === 'light';

  return (
    <div className="w-full h-full flex flex-col justify-between relative z-10 p-8 lg:p-16">
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-4 mb-4">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center shadow-lg 
            ${isLight ? 'bg-cyan-500 text-white shadow-cyan-500/20' : 'bg-cyan-500 text-white shadow-cyan-500/20'}`}>
            <ActivitySquare className="w-6 h-6" />
          </div>
          <div className="flex flex-col">
            <h1 className={`font-display font-bold text-2xl tracking-widest leading-none uppercase ${isLight ? 'text-slate-800' : 'text-white'}`}>SULAIMAN CLINIC</h1>
            <p className={`text-[10px] font-bold tracking-[0.3em] ${isLight ? 'text-cyan-600' : 'text-cyan-400'} uppercase mt-1`}>MANAGEMENT SYSTEM</p>
          </div>
        </div>

        <div className="mt-8 md:mt-20 max-w-lg">
          <h2 className={`font-display text-4xl lg:text-5xl font-light leading-tight ${isLight ? 'text-slate-800' : 'text-slate-100'}`}>
            Precision care<br/><span className={`font-bold ${isLight ? 'text-cyan-600' : 'text-cyan-400'}`}>Powered by intelligence.</span>
          </h2>
          <p className={`mt-6 text-sm lg:text-base leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-400'} max-w-md`}>
            Secure, reliable, and intelligent platform for modern clinic and pharmacy administration. Experience seamless patient care coordination and real-time tracking.
          </p>
        </div>
      </div>

      <div className="mt-12 md:mt-0 grid grid-cols-1 md:grid-cols-3 gap-6 relative z-10 pb-8">
        <SecurityFeature icon={<LockKeyhole />} text="Encryption" desc="AES-256 Bit Data Shield" isLight={isLight} />
        <SecurityFeature icon={<ShieldCheck />} text="Role Access" desc="Hierarchical Permission Control" isLight={isLight} />
        <SecurityFeature icon={<RefreshCcw />} text="Cloud Sync" desc="Auto-redundant Daily Backups" isLight={isLight} />
      </div>
    </div>
  );
}

function SecurityFeature({ icon, text, desc, isLight }: { icon: React.ReactNode, text: string, desc: string, isLight: boolean }) {
  return (
    <div className="flex flex-col gap-2">
      <div className={`flex items-center gap-2 ${isLight ? 'text-cyan-600' : 'text-cyan-400'}`}>
        <div className="[&>svg]:w-4 [&>svg]:h-4">
          {icon}
        </div>
        <span className="text-[10px] font-bold uppercase tracking-wider">{text}</span>
      </div>
      <p className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-500'}`}>{desc}</p>
    </div>
  );
}
