import React from 'react';
import { ShieldCheck, Fingerprint, LockKeyhole, RefreshCcw, ActivitySquare, Cross } from 'lucide-react';
import type { Theme } from '../types';
import { useTheme } from '../context/ThemeContext';
import { getThemeClasses } from '../utils/theme';

interface LeftPanelProps {
  theme: Theme;
}

export function LeftPanel({ theme }: LeftPanelProps) {
  const { logoUrl } = useTheme();
  const themeStyles = getThemeClasses(theme);
  const isLight = theme === 'white';

  return (
    <div className="w-full h-full flex flex-col justify-between relative z-10 p-8 lg:p-16">
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg bg-white/10 border border-white/20 p-1 shrink-0 overflow-hidden">
             <img 
               src={logoUrl} 
               alt="Sulaiman Clinic Logo" 
               referrerPolicy="no-referrer"
               className="w-full h-full object-contain" 
               onError={(e) => { e.currentTarget.src = "/api/logo/image"; }}
             />
          </div>
          <div className="flex flex-col">
            <h1 className={`font-display font-bold text-2xl tracking-widest leading-none uppercase ${themeStyles.headerText}`}>SULAIMAN CLINIC</h1>
            <p className={`text-[10px] font-bold tracking-[0.3em] ${themeStyles.primaryText} uppercase mt-1`}>MANAGEMENT SYSTEM</p>
          </div>
        </div>

        <div className="mt-8 md:mt-20 max-w-lg">
          <h2 className={`font-display text-4xl lg:text-5xl font-light leading-tight ${themeStyles.headerText}`}>
            Precision care<br/><span className={`font-bold ${themeStyles.primaryText}`}>Powered by intelligence.</span>
          </h2>
          <p className={`mt-6 text-sm lg:text-base leading-relaxed ${themeStyles.sidebarText} max-w-md opacity-80`}>
            Secure, reliable, and intelligent platform for modern clinic and pharmacy administration. Experience seamless patient care coordination and real-time tracking.
          </p>
        </div>
      </div>

      <div className="mt-12 md:mt-0 grid grid-cols-1 md:grid-cols-3 gap-6 relative z-10 pb-8">
        <SecurityFeature icon={<LockKeyhole />} text="Encryption" desc="AES-256 Bit Data Shield" themeStyles={themeStyles} />
        <SecurityFeature icon={<ShieldCheck />} text="Role Access" desc="Hierarchical Permission Control" themeStyles={themeStyles} />
        <SecurityFeature icon={<RefreshCcw />} text="Cloud Sync" desc="Auto-redundant Daily Backups" themeStyles={themeStyles} />
      </div>
    </div>
  );
}

function SecurityFeature({ icon, text, desc, themeStyles }: { icon: React.ReactNode, text: string, desc: string, themeStyles: any }) {
  return (
    <div className="flex flex-col gap-2">
      <div className={`flex items-center gap-2 ${themeStyles.primaryText}`}>
        <div className="[&>svg]:w-4 [&>svg]:h-4">
          {icon}
        </div>
        <span className="text-[10px] font-bold uppercase tracking-wider">{text}</span>
      </div>
      <p className={`text-[11px] ${themeStyles.sidebarText} opacity-70`}>{desc}</p>
    </div>
  );
}
