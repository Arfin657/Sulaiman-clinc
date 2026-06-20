import React from 'react';
import { Palette } from 'lucide-react';
import type { Theme } from '../types';

interface ThemeSwitcherProps {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  className?: string; // Add optional className
}

export function ThemeSwitcher({ theme, setTheme, className }: ThemeSwitcherProps) {
  const isLight = theme === 'light';
  
  return (
    <div className={className || "absolute top-6 right-8 z-50"}>
      <div className={`group relative flex items-center gap-2 p-1 rounded-full backdrop-blur-md border transition-all duration-300
        ${isLight ? 'bg-white/60 border-slate-200' : 'bg-white/5 border-white/10 hover:bg-white/10'}`}
      >
        <div className={`flex items-center justify-center w-8 h-8 rounded-full ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
          <Palette className="w-4 h-4" />
        </div>
        
        <div className="flex gap-1 pr-1 w-0 overflow-hidden group-hover:w-auto group-hover:px-1 transition-all duration-300 opacity-0 group-hover:opacity-100">
          <ThemeButton color="bg-slate-900 border border-white/20" selected={theme === 'navy'} onClick={() => setTheme('navy')} tooltip="Navy" />
          <ThemeButton color="bg-slate-100 border border-slate-300" selected={theme === 'light'} onClick={() => setTheme('light')} tooltip="Light" />
          <ThemeButton color="bg-blue-600" selected={theme === 'blue'} onClick={() => setTheme('blue')} tooltip="Blue" />
          <ThemeButton color="bg-emerald-600" selected={theme === 'green'} onClick={() => setTheme('green')} tooltip="Green" />
          <ThemeButton color="bg-purple-600" selected={theme === 'purple'} onClick={() => setTheme('purple')} tooltip="Purple" />
        </div>
      </div>
    </div>
  );
}

function ThemeButton({ color, selected, onClick, tooltip }: { color: string, selected: boolean, onClick: () => void, tooltip: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={tooltip}
      className={`w-6 h-6 rounded-full transition-transform duration-200 hover:scale-110 shrink-0 ${color} ${selected ? 'ring-2 ring-white/50 ring-offset-1 ring-offset-transparent' : ''}`}
    />
  );
}
