import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, Stethoscope, HeartPulse, UserCircle2, Lock, Eye, EyeOff, AlertCircle } from 'lucide-react';
import type { Theme, Role } from '../types';

interface LoginFormProps {
  key?: string;
  theme: Theme;
  portal: 'admin' | 'staff';
  onForgotPassword: () => void;
  onLogin: (role: Role, user: any) => void;
  onSwitchPortal: (newPortal: 'admin' | 'staff') => void;
}

export function LoginForm({ theme, portal, onForgotPassword, onLogin, onSwitchPortal }: LoginFormProps) {
  const [role, setRole] = useState<'doctor' | 'nurse'>('doctor');
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const isLight = theme === 'light';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!rememberMe) {
      setError("Please select Remember My Device before continuing.");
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
        setError(data.error || "Invalid User ID or Password");
        setIsLoading(false);
        return;
      }

      // Successful login
      onLogin(data.user.role, data.user);
    } catch (err) {
      console.error(err);
      setError("An error occurred during login. Please try again.");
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
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-2">
          {portal === 'admin' ? (
            <div className="p-1.5 rounded-lg bg-cyan-500/20 text-cyan-400">
              <Shield className="w-5 h-5" />
            </div>
          ) : (
            <div className="p-1.5 rounded-lg bg-pink-500/20 text-pink-400">
              <Stethoscope className="w-5 h-5" />
            </div>
          )}
          <span className={`text-xs font-bold uppercase tracking-widest ${isLight ? 'text-cyan-600' : 'text-cyan-400'}`}>
            {portal === 'admin' ? 'Admin Gateway' : 'Staff Gateway'}
          </span>
        </div>
        <h2 className={`font-display text-2xl font-bold ${isLight ? 'text-slate-800' : 'text-white'} tracking-tight`}>
          {portal === 'admin' ? 'Administrator Login' : 'Clinic Staff Login'}
        </h2>
        <p className={`text-xs mt-1 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
          {portal === 'admin' 
            ? 'Only SULAIMAN CLINIC administration credentials accepted here' 
            : 'Select your clinic role below to enter the system'}
        </p>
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
            />
            <RoleCard 
              id="nurse" 
              icon={<HeartPulse className="w-4 h-4" />} 
              label="Nurse" 
              selected={role === 'nurse'} 
              onClick={() => setRole('nurse')}
              isLight={isLight}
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
          <label className={`block text-[10px] font-bold uppercase tracking-wider ml-1 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
            {portal === 'admin' ? 'Admin User ID' : 'User ID'}
          </label>
          <div className="relative">
            <input 
              type="text" 
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              placeholder={portal === 'admin' ? "e.g. SULAIMAN007" : "Enter your ID"}
              className={`w-full rounded-xl px-4 py-3 text-sm focus:outline-none transition-colors
                ${isLight 
                  ? 'bg-white/80 border border-slate-200 text-slate-800 placeholder:text-slate-400 focus:border-cyan-500/50' 
                  : 'bg-slate-900/50 border border-white/10 text-white placeholder:text-slate-600 focus:border-cyan-500/50'}`}
              required
            />
            <div className={`absolute right-4 top-1/2 -translate-y-1/2 ${isLight ? 'text-slate-400' : 'text-slate-600'}`}>
              <UserCircle2 className="h-4 w-4" />
            </div>
          </div>
        </div>

        {/* Password Field */}
        <div className="space-y-2">
          <label className={`block text-[10px] font-bold uppercase tracking-wider ml-1 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
            Password
          </label>
          <div className="relative">
            <input 
              type={showPassword ? "text" : "password"} 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className={`w-full rounded-xl px-4 py-3 text-sm focus:outline-none transition-colors pr-12
                ${isLight 
                  ? 'bg-white/80 border border-slate-200 text-slate-800 placeholder:text-slate-400 focus:border-cyan-500/50' 
                  : 'bg-slate-900/50 border border-white/10 text-white placeholder:text-slate-600 focus:border-cyan-500/50'}`}
              required
            />
            <button 
              type="button"
              className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? (
                <EyeOff className={`h-4 w-4 ${isLight ? 'text-slate-400 hover:text-slate-600' : 'text-slate-600 hover:text-slate-400'}`} />
              ) : (
                <Eye className={`h-4 w-4 ${isLight ? 'text-slate-400 hover:text-slate-600' : 'text-slate-600 hover:text-slate-400'}`} />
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
              className="h-4 w-4 rounded border-gray-300 text-cyan-500 focus:ring-cyan-500 bg-white/10 cursor-pointer" 
            />
          </div>
          <label htmlFor="remember-me" className={`ml-2 block text-xs cursor-pointer select-none leading-normal ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
            Remember My Device
          </label>
        </div>

        {/* Buttons */}
        <div className="pt-4 flex flex-col gap-3">
          <button 
            type="submit" 
            disabled={isLoading}
            className={`w-full flex justify-center items-center py-3 rounded-xl font-bold shadow-lg transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-70 disabled:hover:scale-100 cursor-pointer
            ${isLight 
              ? 'bg-cyan-500 hover:bg-cyan-400 text-white shadow-cyan-200/50' 
              : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-cyan-500/20'}`}
          >
            {isLoading ? "Authenticating..." : "Login"}
          </button>
          
          <button 
            type="button" 
            onClick={onForgotPassword}
            className={`w-full text-[11px] hover:text-slate-300 transition-colors font-medium text-center uppercase tracking-widest cursor-pointer ${
              isLight ? 'text-slate-500 hover:text-slate-700' : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            Forgot Password
          </button>
        </div>
      </form>

      {/* Switch Gateway / Portal Option */}
      <div className="mt-6 pt-5 border-t border-white/5 flex flex-col items-center gap-2">
        {portal === 'admin' ? (
          <button 
            onClick={() => onSwitchPortal('staff')}
            className={`text-xs font-semibold hover:underline flex items-center gap-1.5 cursor-pointer ${isLight ? 'text-cyan-600' : 'text-cyan-400'}`}
          >
            Are you a clinic staff member? Enter Staff Portal &rarr;
          </button>
        ) : (
          <button 
            onClick={() => onSwitchPortal('admin')}
            className={`text-xs font-semibold hover:underline flex items-center gap-1.5 cursor-pointer ${isLight ? 'text-cyan-600' : 'text-cyan-400'}`}
          >
            Are you an administrator? Enter Admin Portal &rarr;
          </button>
        )}
      </div>

      <div className="mt-8">
        <div className={`flex items-center justify-center gap-2 ${isLight ? 'opacity-60' : 'opacity-40'}`}>
          <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
          <span className={`text-[9px] font-bold uppercase tracking-[0.2em] ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>Enterprise Security Enabled</span>
        </div>
      </div>
    </motion.div>
  );
}

function RoleCard({ id, icon, label, selected, onClick, isLight }: any) {
  let containerClasses = "";
  let iconContainerClasses = "";
  let textClasses = "text-[10px] font-bold uppercase tracking-wider";

  if (selected) {
    containerClasses = `border ${isLight ? 'border-cyan-500/30 bg-cyan-50/50 shadow-sm' : 'border-cyan-400/50 bg-cyan-500/10 shadow-[0_0_15px_rgba(34,211,238,0.2)]'}`;
    iconContainerClasses = `p-1.5 rounded-lg ${isLight ? 'bg-cyan-500 text-white' : 'bg-cyan-500 text-white'}`;
    textClasses += ` ${isLight ? 'text-cyan-700' : 'text-cyan-400'}`;
  } else {
    containerClasses = `border transition-colors duration-200 cursor-pointer ${isLight ? 'border-slate-200 bg-white/60 hover:bg-white' : 'border-white/10 bg-white/5 hover:bg-white/10'}`;
    iconContainerClasses = `p-1.5 rounded-lg ${isLight ? 'bg-slate-100 text-slate-500' : 'bg-slate-800 text-slate-400'}`;
    textClasses += ` ${isLight ? 'text-slate-500' : 'text-slate-400'}`;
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
