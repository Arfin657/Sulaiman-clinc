import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, UserCircle2, Lock, CheckCircle2, AlertCircle } from 'lucide-react';
import type { Theme } from '../types';

interface ResetPasswordFormProps {
  key?: React.Key;
  theme: Theme;
  onBack: () => void;
}

export function ResetPasswordForm({ theme, onBack }: ResetPasswordFormProps) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'success'>('idle');
  const [userId, setUserId] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const getThemeColors = () => {
    switch (theme) {
      case 'light': return { text: 'text-slate-800', accent: 'bg-cyan-500', glow: 'shadow-cyan-200/50' };
      case 'green': return { text: 'text-white', accent: 'bg-emerald-500', glow: 'shadow-emerald-500/50' };
      case 'purple': return { text: 'text-white', accent: 'bg-purple-500', glow: 'shadow-purple-500/50' };
      case 'blue': return { text: 'text-white', accent: 'bg-blue-500', glow: 'shadow-blue-500/50' };
      case 'navy':
      default: return { text: 'text-white', accent: 'bg-cyan-500', glow: 'shadow-cyan-500/50' };
    }
  };

  const colors = getThemeColors();
  const isLight = theme === 'light';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setStatus('loading');
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ userId, newPassword })
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to reset password.");
        setStatus('idle');
        return;
      }

      setStatus('success');
    } catch (err) {
      setError("An error occurred. Please try again later.");
      setStatus('idle');
    }
  };

  if (status === 'success') {
    return (
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md text-center py-8"
      >
        <div className="flex justify-center mb-6">
          <div className="rounded-full bg-emerald-500/20 p-3">
            <CheckCircle2 className="w-16 h-16 text-emerald-500" />
          </div>
        </div>
        <h2 className={`font-display text-2xl font-bold mb-2 ${colors.text}`}>Password Changed Successfully</h2>
        <p className={`mb-8 ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
          Your account password has been updated. You can now login with your new credentials.
        </p>
        <button 
          onClick={onBack}
          className={`w-full py-3.5 px-4 rounded-xl text-sm font-bold text-white shadow-lg transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] ${colors.accent} ${colors.glow}`}
        >
          Return to Login
        </button>
      </motion.div>
    );
  }

  return (
    <motion.div 
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      className="w-full max-w-md"
    >
      <div className="mb-2">
        <button 
          onClick={onBack}
          className={`flex items-center text-sm font-medium transition-colors mb-6 ${isLight ? 'text-slate-500 hover:text-slate-800' : 'text-slate-400 hover:text-white'}`}
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to login
        </button>
      </div>

      <div className="mb-8">
        <h2 className={`font-display text-3xl font-bold mb-2 ${colors.text} tracking-tight`}>Reset Password</h2>
        <p className={isLight ? 'text-slate-500' : 'text-slate-300'}>Enter your User ID and new password</p>
      </div>

      <AnimatePresence>
        {error && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={`mb-6 p-3 rounded-xl flex items-center gap-3 text-sm font-medium ${isLight ? 'bg-rose-50 text-rose-600 border border-rose-200' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'}`}
          >
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <p>{error}</p>
          </motion.div>
        )}
      </AnimatePresence>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <label className={`block text-[10px] font-bold uppercase tracking-wider ml-1 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>User Identification</label>
          <div className="relative">
            <input 
              type="text" 
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              placeholder="Enter your ID"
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

        <div className="space-y-2">
          <label className={`block text-[10px] font-bold uppercase tracking-wider ml-1 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>New Password</label>
          <div className="relative">
            <input 
              type="password" 
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="••••••••"
              className={`w-full rounded-xl px-4 py-3 text-sm focus:outline-none transition-colors
                ${isLight 
                  ? 'bg-white/80 border border-slate-200 text-slate-800 placeholder:text-slate-400 focus:border-cyan-500/50' 
                  : 'bg-slate-900/50 border border-white/10 text-white placeholder:text-slate-600 focus:border-cyan-500/50'}`}
              required
            />
            <div className={`absolute right-4 top-1/2 -translate-y-1/2 ${isLight ? 'text-slate-400' : 'text-slate-600'}`}>
              <Lock className="h-4 w-4" />
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <label className={`block text-[10px] font-bold uppercase tracking-wider ml-1 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Confirm Password</label>
          <div className="relative">
            <input 
              type="password" 
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              className={`w-full rounded-xl px-4 py-3 text-sm focus:outline-none transition-colors
                ${isLight 
                  ? 'bg-white/80 border border-slate-200 text-slate-800 placeholder:text-slate-400 focus:border-cyan-500/50' 
                  : 'bg-slate-900/50 border border-white/10 text-white placeholder:text-slate-600 focus:border-cyan-500/50'}`}
              required
            />
            <div className={`absolute right-4 top-1/2 -translate-y-1/2 ${isLight ? 'text-slate-400' : 'text-slate-600'}`}>
              <Lock className="h-4 w-4" />
            </div>
          </div>
        </div>

        <div className="pt-4 flex flex-col gap-3">
          <button 
            type="submit" 
            disabled={status === 'loading'}
            className={`w-full flex justify-center items-center py-3 rounded-xl font-bold shadow-lg transition-all duration-300 
            ${status !== 'loading' ? 'hover:scale-[1.02] active:scale-[0.98]' : 'opacity-80 cursor-wait'} 
            ${isLight ? 'bg-cyan-500 hover:bg-cyan-400 text-white shadow-cyan-200/50' : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-cyan-500/20'}`}
          >
            {status === 'loading' ? 'Resetting...' : 'Reset Password'}
          </button>
        </div>
      </form>
    </motion.div>
  );
}
