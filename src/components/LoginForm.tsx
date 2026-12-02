import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, Stethoscope, HeartPulse, UserCircle2, Lock, Eye, EyeOff, AlertCircle } from 'lucide-react';
import type { Theme, Role } from '../types';
import { useTheme } from '../context/ThemeContext';

import { getThemeClasses } from '../utils/theme';

interface LoginFormProps {
  key?: string;
  theme: Theme;
  portal: 'admin' | 'staff';
  onLogin: (role: Role, user: any) => void;
  onSwitchPortal: (newPortal: 'admin' | 'staff') => void;
}

export function LoginForm({ theme, portal, onLogin, onSwitchPortal }: LoginFormProps) {
  const { logoUrl } = useTheme();
  const [role, setRole] = useState<'doctor' | 'nurse'>('doctor');
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('expired') === 'true') {
        return "Your session has expired. Please log in again.";
      }
    } catch (e) {}
    return null;
  });
  const [isLoading, setIsLoading] = useState(false);

  const themeStyles = getThemeClasses(theme);
  const isLight = theme === 'white';

  const curTheme = {
    btnBg: themeStyles.primaryBg,
    btnText: themeStyles.primaryText,
    accentText: themeStyles.primaryText,
    ring: themeStyles.ring,
    activeBorder: `border-theme-primary/60`,
    activeBg: `bg-theme-sidebar-active-bg`,
    activeIconBg: themeStyles.primaryBg
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!userId.trim() || !password.trim() || (portal === 'staff' && !role)) {
      setError("Invalid User ID or Password.");
      return;
    }

    if (!rememberMe) {
      setError("Please select Remember My Device");
      return;
    }

    setIsLoading(true);
    try {
      const payload = {
        userId: userId.trim(),
        password,
        portal,
        selectedRole: portal === 'admin' ? 'admin' : role
      };

      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid User ID or Password.");
        setIsLoading(false);
        return;
      }

      if (data.token) {
        localStorage.setItem('auth_token', data.token);
      }

      // Successful login
      onLogin(data.user.role, data.user);
    } catch (err) {
      setError("Invalid User ID or Password.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="w-full max-w-md"
    >
      <div className="mb-8 flex flex-col items-center justify-center">
          {/* Logo Section */}
          <div className="flex flex-col items-center justify-center mb-4">
             <img 
               src={logoUrl} 
               alt="Sulaiman Clinic Logo" 
               referrerPolicy="no-referrer"
               className="w-[60px] h-[60px] md:w-[80px] md:h-[80px] object-contain mb-4" 
               onError={(e) => { e.currentTarget.src = "/api/logo/image"; }}
             />
             <h1 className={`text-2xl font-bold tracking-wider ${themeStyles.headerText}`}>SULAIMAN CLINIC</h1>
          </div>
         
         <div className="text-center mt-8">
            <h2 className={`text-2xl font-bold ${themeStyles.headerText}`}>Welcome Back</h2>
            <p className={`text-sm mt-1 ${themeStyles.sidebarText}`}>Login to continue</p>
         </div>
      </div>

      {/* Role Selector Card Toggle (Staff Portal only) */}
      {portal === 'staff' && (
        <div className="mb-6">
          <div className="grid grid-cols-2 gap-4">
            <RoleCard 
              id="doctor" 
              icon={<Stethoscope className="w-4 h-4" />} 
              label="Doctor" 
              selected={role === 'doctor'} 
              onClick={() => setRole('doctor')}
              isLight={isLight}
              curTheme={curTheme}
              themeStyles={themeStyles}
            />
            <RoleCard 
              id="nurse" 
              icon={<HeartPulse className="w-4 h-4" />} 
              label="Nurse" 
              selected={role === 'nurse'} 
              onClick={() => setRole('nurse')}
              isLight={isLight}
              curTheme={curTheme}
              themeStyles={themeStyles}
            />
          </div>
        </div>
      )}

      {/* Error Alert Display */}
      <AnimatePresence>
        {error && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={`mb-6 p-4 rounded-xl flex items-center gap-3 text-sm font-medium border ${
              isLight 
                ? 'bg-rose-50 text-rose-600 border-rose-200' 
                : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
            }`}
          >
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <p className="leading-tight">{error}</p>
          </motion.div>
        )}
      </AnimatePresence>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* User ID Field */}
        <div className="space-y-2">
          <label className={`block text-xs font-medium ml-1 ${themeStyles.sidebarText}`}>
            {portal === 'admin' ? 'Admin User ID' : 'User ID'}
          </label>
          <div className="relative">
            <input 
              type="text" 
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              placeholder="Enter User ID"
              className={`w-full rounded-xl px-4 py-3.5 text-base font-medium focus:outline-none transition-colors
                bg-theme-header-bg border-theme-sidebar-border ${themeStyles.headerText} placeholder:opacity-50 ${curTheme.ring}`}
              required
            />
            <div className={`absolute right-4 top-1/2 -translate-y-1/2 ${themeStyles.sidebarText} opacity-70`}>
              <UserCircle2 className="h-4 w-4" />
            </div>
          </div>
        </div>

        {/* Password Field */}
        <div className="space-y-2">
          <label className={`block text-xs font-medium ml-1 ${themeStyles.sidebarText}`}>
            Password
          </label>
          <div className="relative">
            <input 
              type={showPassword ? "text" : "password"} 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className={`w-full rounded-xl px-4 py-3.5 text-base font-medium focus:outline-none transition-colors pr-12
                bg-theme-header-bg border-theme-sidebar-border ${themeStyles.headerText} placeholder:opacity-50 ${curTheme.ring}`}
              required
            />
            <button 
              type="button"
              className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? (
                <EyeOff className={`h-4 w-4 ${themeStyles.sidebarText} hover:opacity-80`} />
              ) : (
                <Eye className={`h-4 w-4 ${themeStyles.sidebarText} hover:opacity-80`} />
              )}
            </button>
          </div>
        </div>

        {/* Remember My Device Checkbox */}
        <div className="pt-2 flex items-start">
          <div className="flex items-center h-5">
            <input 
              id="remember-me" 
              type="checkbox" 
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className={`h-4 w-4 rounded border-theme-sidebar-border bg-theme-header-bg text-theme-primary cursor-pointer ${curTheme.ring}`} 
            />
          </div>
          <label htmlFor="remember-me" className={`ml-2 block text-xs cursor-pointer select-none leading-normal ${themeStyles.sidebarText}`}>
            Remember My Device
          </label>
        </div>

        {/* Buttons */}
        <div className="pt-4 flex flex-col gap-3">
          <button 
            type="submit" 
            disabled={isLoading}
            className={`w-full flex justify-center items-center py-3.5 rounded-xl font-medium text-base shadow-lg transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-70 disabled:hover:scale-100 cursor-pointer ${curTheme.btnBg}`}
          >
            {isLoading ? "Authenticating..." : "Login"}
          </button>
        </div>
      </form>

      {/* Switch Gateway / Portal Option */}
      <div className="mt-6 pt-5 flex flex-col items-center gap-2 border-t border-theme-sidebar-border">
        <button 
          onClick={() => onSwitchPortal(portal === 'admin' ? 'staff' : 'admin')}
          className={`text-xs font-bold uppercase tracking-wider hover:opacity-80 transition-opacity flex items-center gap-2 ${themeStyles.sidebarText}`}
        >
          {portal === 'admin' ? (
            <>Switch to Staff Portal <Stethoscope className="w-3 h-3" /></>
          ) : (
            <>Switch to Admin Portal <Shield className="w-3 h-3" /></>
          )}
        </button>
      </div>

      <div className="mt-8">
        <div className={`flex items-center justify-center gap-2 opacity-60`}>
          <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
          <span className={`text-[9px] font-bold uppercase tracking-[0.2em] ${themeStyles.sidebarText}`}>SULAIMAN CLINIC MANAGEMENT SYSTEM</span>
        </div>
      </div>
    </motion.div>
  );
}

function RoleCard({ id, icon, label, selected, onClick, themeStyles, curTheme }: any) {
  let containerClasses = "";
  let iconContainerClasses = "";
  let textClasses = "text-xs font-medium tracking-wide";

  if (selected) {
    containerClasses = `border ${curTheme.activeBorder} ${curTheme.activeBg}`;
    iconContainerClasses = `p-1.5 rounded-lg ${curTheme.activeIconBg}`;
    textClasses += ` ${curTheme.accentText}`;
  } else {
    containerClasses = `border transition-colors duration-200 cursor-pointer border-theme-sidebar-border bg-theme-header-bg hover:opacity-80`;
    iconContainerClasses = `p-1.5 rounded-lg bg-black/5 dark:bg-white/5 ${themeStyles.sidebarText}`;
    textClasses += ` ${themeStyles.sidebarText}`;
  }

  return (
    <div 
      className={`flex flex-col items-center justify-center gap-2 p-3 rounded-xl transition-all duration-200 hover:scale-[1.02] ${containerClasses}`} 
      onClick={onClick}
    >
      <div className={iconContainerClasses}>
        {icon}
      </div>
      <span className={textClasses}>{label}</span>
    </div>
  );
}
