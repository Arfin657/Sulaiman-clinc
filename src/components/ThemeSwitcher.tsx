import React, { useState, useRef, useEffect } from 'react';
import { X } from 'lucide-react';
import type { Theme } from '../types';

interface ThemeSwitcherProps {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  className?: string;
  user?: any;
  isLight?: boolean;
}

export function ThemeSwitcher({ theme, setTheme, className, user, isLight }: ThemeSwitcherProps) {
  const [isOpen, setIsOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const handleSelect = async (newTheme: Theme) => {
    setTheme(newTheme);
    setIsOpen(false);
    
    // Always save locally
    localStorage.setItem('clinic_guest_theme', newTheme);
    
    // Attempt saving to DB if user is provided
    if (user?.id) {
       try {
         await fetch(`/api/users/${user.id}/theme`, {
           method: 'PUT',
           headers: { 'Content-Type': 'application/json' },
           body: JSON.stringify({ themePreference: newTheme })
         });
         
         // Update local storage user
         const storedStr = localStorage.getItem(user.role === 'Admin' ? 'clinic_admin_user' : 'clinic_user');
         if (storedStr) {
            const parsed = JSON.parse(storedStr);
            parsed.themePreference = newTheme;
            localStorage.setItem(user.role === 'Admin' ? 'clinic_admin_user' : 'clinic_user', JSON.stringify(parsed));
         }
       } catch (err) {
         // ignore
       }
    }
  };

  const colors: { id: Theme; bg: string; name: string }[] = [
    { id: 'navy', bg: 'bg-slate-900 border border-slate-700', name: 'Navy Blue' },
    { id: 'black', bg: 'bg-black border border-white/20', name: 'Black' },
    { id: 'white', bg: 'bg-white border border-slate-300', name: 'White' },
  ];

  return (
    <div className={`relative ${className || ''}`} ref={panelRef}>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center justify-center p-2 rounded-full transition-all active:scale-95 border ${
          isLight 
            ? 'bg-slate-100/80 hover:bg-slate-200/50 text-slate-800 border-slate-300/60 shadow-sm' 
            : 'bg-white/5 hover:bg-white/10 text-white border-white/10'
        }`}
        title="Choose theme color"
      >
        <span className="text-xl leading-none">🎨</span>
      </button>

      {isOpen && (
        <div className="absolute top-full right-0 mt-3 w-72 md:w-80 p-4 rounded-2xl shadow-2xl backdrop-blur-xl border border-slate-200/20 z-50 animate-in fade-in slide-in-from-top-2 bg-white text-slate-800">
          <div className="flex justify-between items-center mb-4 border-b pb-3">
            <h3 className="font-bold uppercase tracking-wider text-sm opacity-80 text-slate-800">Select Theme</h3>
            <button onClick={() => setIsOpen(false)} className="opacity-50 hover:opacity-100 text-slate-800">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
          
          <div className="flex flex-col gap-3 max-h-64 overflow-y-auto custom-scrollbar">
            {colors.map(c => {
              const isActive = theme === c.id;
              return (
                <button 
                  key={c.id} 
                  onClick={() => handleSelect(c.id)}
                  className={`p-3 rounded-xl flex items-center gap-3 transition-all text-left border ${
                    isActive 
                      ? 'bg-sky-50 border-sky-200 shadow-sm' 
                      : 'bg-slate-50 hover:bg-slate-100 border-slate-100'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-full shrink-0 ${c.bg}`} />
                  <div className="flex flex-col">
                    <span className={`text-sm font-bold ${isActive ? 'text-sky-700' : 'text-slate-700'}`}>{c.name}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
