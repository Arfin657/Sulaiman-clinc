import React, { createContext, useContext, useState, useEffect } from 'react';
import type { Theme } from '../types';

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  isLight: boolean;
  logoUrl: string;
  reloadLogo: () => Promise<void>;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

interface ThemeVariables {
  primary: string;
  primaryHover: string;
  primaryText: string;
  primaryBg: string;
  primaryContrast: string;
  sidebarBg: string;
  sidebarText: string;
  sidebarBorder: string;
  sidebarActiveBg: string;
  sidebarActiveText: string;
  headerBg: string;
  headerText: string;
  headerBorder: string;
  accentBg: string;
  ring: string;
}

const themeConfigs: Record<Theme, ThemeVariables> = {
  navy: {
    primary: '#1e293b',
    primaryHover: '#0f172a',
    primaryText: '#ffffff',
    primaryBg: 'rgba(30, 41, 59, 0.4)',
    primaryContrast: '#ffffff',
    sidebarBg: '#0f172a',
    sidebarText: '#cbd5e1',
    sidebarBorder: '#1e293b',
    sidebarActiveBg: '#1e293b',
    sidebarActiveText: '#ffffff',
    headerBg: '#0f172a',
    headerText: '#ffffff',
    headerBorder: '#1e293b',
    accentBg: '#0f172a',
    ring: '#ffffff',
  },
  black: {
    primary: '#000000',
    primaryHover: '#171717',
    primaryText: '#ffffff',
    primaryBg: '#262626',
    primaryContrast: '#ffffff',
    sidebarBg: '#000000',
    sidebarText: '#d4d4d8',
    sidebarBorder: '#171717',
    sidebarActiveBg: '#171717',
    sidebarActiveText: '#ffffff',
    headerBg: '#000000',
    headerText: '#ffffff',
    headerBorder: '#171717',
    accentBg: '#000000',
    ring: '#262626',
  },
  white: {
    primary: '#ffffff',
    primaryHover: '#f8fafc',
    primaryText: '#000000',
    primaryBg: '#f1f5f9',
    primaryContrast: '#000000',
    sidebarBg: '#ffffff',
    sidebarText: '#000000',
    sidebarBorder: '#cbd5e1',
    sidebarActiveBg: '#e0f2fe',
    sidebarActiveText: '#000000',
    headerBg: '#ffffff',
    headerText: '#000000',
    headerBorder: '#cbd5e1',
    accentBg: '#ffffff',
    ring: '#000000',
  },
};

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<Theme>(() => {
    try {
      const savedUser = localStorage.getItem('clinic_user');
      const parsed = savedUser ? JSON.parse(savedUser) : null;
      if (parsed?.themePreference && parsed.themePreference !== 'light') return parsed.themePreference;
      const guestTheme = localStorage.getItem('clinic_guest_theme');
      if (guestTheme && guestTheme !== 'light') return guestTheme as Theme;
      return 'navy';
    } catch {
      return 'navy';
    }
  });

  const isLight = theme === 'white';

  const [logoUrl, setLogoUrl] = useState<string>('/api/logo/image');

  const reloadLogo = async () => {
    try {
      const res = await fetch('/api/logo');
      if (res.ok) {
        const data = await res.json();
        if (data && data.logoPath) {
          setLogoUrl(data.logoPath);
        }
      }
    } catch (e) {
      // Silently fail if logo cannot be fetched
    }
  };

  useEffect(() => {
    reloadLogo();
  }, []);

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme);
    localStorage.setItem('clinic_guest_theme', newTheme);
  };

  useEffect(() => {
    const config = themeConfigs[theme] || themeConfigs.navy;
    const root = document.documentElement;
    
    if (theme === 'white') {
      document.body.classList.add('theme-white');
    } else {
      document.body.classList.remove('theme-white');
    }
    
    root.style.setProperty('--theme-primary', config.primary);
    root.style.setProperty('--theme-primary-hover', config.primaryHover);
    root.style.setProperty('--theme-primary-text', config.primaryText);
    root.style.setProperty('--theme-primary-bg', config.primaryBg);
    root.style.setProperty('--theme-primary-contrast', config.primaryContrast);
    root.style.setProperty('--theme-sidebar-bg', config.sidebarBg);
    root.style.setProperty('--theme-sidebar-text', config.sidebarText);
    root.style.setProperty('--theme-sidebar-border', config.sidebarBorder);
    root.style.setProperty('--theme-sidebar-active-bg', config.sidebarActiveBg);
    root.style.setProperty('--theme-sidebar-active-text', config.sidebarActiveText);
    root.style.setProperty('--theme-header-bg', config.headerBg);
    root.style.setProperty('--theme-header-text', config.headerText);
    root.style.setProperty('--theme-header-border', config.headerBorder);
    root.style.setProperty('--theme-accent-bg', config.accentBg);
    root.style.setProperty('--theme-ring', config.ring);

    // Inject dynamic CSS to strictly enforce the user's requested backgrounds and text colors
    let pageBg = '';
    let cardBg = '';
    let cardBorder = '';
    let textColor = '';
    let textMuted = '';
    let btnBg = '';
    let btnText = '';
    
    switch(theme) {
      case 'black':
        pageBg = '#000000';
        cardBg = '#111111'; // Black theme card dark background
        cardBorder = '#262626';
        textColor = '#ffffff';
        textMuted = '#d4d4d8';
        btnBg = '#262626'; // Black theme button bg
        btnText = '#ffffff'; // White text
        break;
      case 'white':
        pageBg = '#ffffff';
        cardBg = '#ffffff'; // Dashboard Cards -> White Background
        cardBorder = '#e2e8f0'; 
        textColor = '#000000'; // All fonts must be Black
        textMuted = '#000000'; // Ensure everything is black
        btnBg = '#000000';
        btnText = '#ffffff'; 
        break;
      case 'navy': // Navy Blue Theme
        pageBg = '#0f172a'; // Navy Blue
        cardBg = '#1e293b'; // Navy card bg
        cardBorder = '#334155';
        textColor = '#ffffff';
        textMuted = '#94a3b8';
        btnBg = '#334155'; // Navy Blue button bg
        btnText = '#ffffff'; // White Text
        break;
      default:
        pageBg = '#0f172a';
        cardBg = '#1e293b';
        cardBorder = '#334155';
        textColor = '#ffffff';
        textMuted = '#94a3b8';
        btnBg = '#334155';
        btnText = '#ffffff';
    }

    const styleId = 'theme-dynamic-styles';
    let styleEl = document.getElementById(styleId);
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }
    
    styleEl.innerHTML = `
      body, .min-h-screen, .bg-slate-950, .bg-slate-900, .bg-slate-50, .bg-blue-950, .bg-slate-100, .bg-slate-950\\/70, .bg-white\\/90 {
        background-color: ${pageBg} !important;
      }
      .bg-white\\/60, .bg-white\\/5, .bg-slate-900\\/50, .bg-slate-800, .bg-white, .bg-blue-900, .bg-white\\/10, .bg-white\\/20, .bg-slate-900\\/90, .bg-slate-50\\/50 {
        background-color: ${cardBg} !important;
      }
      .border-white\\/10, .border-white\\/80, .border-slate-200\\/60, .border-slate-200, .border-slate-300, .border-slate-700, .border-slate-800, .border-blue-800 {
        border-color: ${cardBorder} !important;
      }
      
      /* Target all text elements to force proper colors except chart text and custom styled buttons */
      body, p, h1, h2, h3, h4, h5, h6, label, div:not(.bg-white):not([class*="bg-cyan"]):not(.recharts-tooltip-wrapper), td, th, li, a {
        color: ${textColor} !important;
      }
      
      span:not(.text-rose-500):not(.text-red-400):not(.text-emerald-400):not(.text-green-500):not(.text-amber-500):not(.text-orange-500):not(.text-cyan-400) {
        color: ${textColor} !important;
      }
      
      /* Class based text color overrides */
      .text-slate-800, .text-slate-900, .text-slate-700, .text-slate-600, .text-white, .text-blue-900, .text-blue-400, .text-blue-700, .text-slate-300, .text-slate-200 {
        color: ${textColor} !important;
      }
      .text-slate-500, .text-slate-400, .text-gray-400, .text-gray-500 {
        color: ${textMuted} !important;
      }
      
      ${theme === 'white' ? `
      /* Global White Theme Override: All fonts and icons must be Black */
      .text-rose-500, .text-rose-600, .text-red-500, .text-red-600, .text-red-400, 
      .text-emerald-500, .text-emerald-400, .text-green-500, .text-green-600, .text-green-400,
      .text-orange-500, .text-orange-600, .text-amber-500, .text-amber-600, .text-yellow-500,
      .text-cyan-400, .text-cyan-500, .text-cyan-600, .text-blue-500, .text-blue-600, .text-purple-700 {
        color: #000000 !important;
      }
      ` : `
      /* Preserve functional colors for alerts, totals, statuses and deletes */
      .text-rose-500, .text-rose-600, .text-red-500, .text-red-600, .text-red-400, .bg-red-500\\/10, .bg-rose-500\\/10 {
        color: #ef4444 !important;
      }
      .text-emerald-500, .text-emerald-400, .text-green-500, .text-green-600, .text-green-400 {
        color: #10b981 !important;
      }
      .text-orange-500, .text-orange-600, .text-amber-500, .text-amber-600, .text-yellow-500, .bg-rose-500\\/15 {
        color: #f97316 !important;
      }
      .text-cyan-400, .text-cyan-500 {
        color: #22d3ee !important;
      }
      `}
      
      /* Keep recharts charts completely visible and adaptive */
      .recharts-text tspan, .recharts-label, .recharts-legend-item-text {
        fill: ${textColor} !important;
        color: ${textColor} !important;
      }
      .recharts-cartesian-grid-horizontal line, .recharts-cartesian-grid-vertical line {
        stroke: ${theme === 'white' ? '#cbd5e1' : '#334155'} !important;
        stroke-opacity: 0.6 !important;
      }
      .recharts-tooltip-cursor {
        fill: ${theme === 'white' ? '#f1f5f9' : '#1e293b'} !important;
        fill-opacity: 0.4 !important;
      }
      .recharts-default-tooltip {
        background-color: ${theme === 'white' ? '#ffffff' : '#0f172a'} !important;
        border-color: ${cardBorder} !important;
        box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1) !important;
      }
      .recharts-default-tooltip .recharts-tooltip-item {
        color: ${theme === 'white' ? '#0f172a' : '#ffffff'} !important;
      }
      
      /* Make sure input fields have correct backgrounds and borders */
      input, select, textarea {
        background-color: ${theme === 'white' ? '#ffffff' : 'rgba(255,255,255,0.06)'} !important;
        color: ${textColor} !important;
        border-color: ${cardBorder} !important;
      }
      
      /* Buttons styling */
      button, .btn, a.btn, input[type="button"], input[type="submit"] {
        color: ${theme === 'white' ? '#000000' : btnText} !important;
      }
      
      button.bg-blue-600, button.bg-cyan-600, button.bg-cyan-700, button.bg-blue-500, .bg-gradient-to-r.from-blue-600.to-cyan-500, .bg-blue-600, .bg-cyan-600, .bg-cyan-500\\/20, .bg-blue-500\\/20, .bg-blue-100, .bg-cyan-50, .bg-cyan-500\\/10, .bg-gradient-to-r, .bg-cyan-500 {
        background: ${btnBg} !important;
        color: ${btnText} !important;
        border: 1px solid ${cardBorder} !important;
      }
      
      button[title="Black"] { background-color: #000000 !important; border-color: #333333 !important; }
      button[title="White"] { background-color: #ffffff !important; border-color: #cccccc !important; }
      button[title="Medical Blue"] { background-color: #2563eb !important; border-color: #1d4ed8 !important; }
      button[title="Navy Blue"] { background-color: #0f172a !important; border-color: #000000 !important; }
      button[title="Light Theme"] { background-color: #f3f4f6 !important; border-color: #cccccc !important; }
    `;

  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, isLight, logoUrl, reloadLogo }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
