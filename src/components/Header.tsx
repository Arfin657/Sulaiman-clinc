import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { Bell, Search, Menu } from 'lucide-react';
import { ThemeSwitcher } from './ThemeSwitcher';
import type { Theme, Role } from '../types';

interface HeaderProps {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  role: Role;
  user: any;
  toggleSidebar: () => void;
}

export function Header({ theme, setTheme, role, user, toggleSidebar }: HeaderProps) {
  const [time, setTime] = useState(new Date());
  
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const isLight = theme === 'light';

  const getGreeting = () => {
    const hour = time.getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 18) return 'Good Afternoon';
    return 'Good Evening';
  };

  const getWelcomeText = () => {
    if (user?.fullName) {
      if (role === 'doctor') {
        const hasDr = user.fullName.toLowerCase().startsWith('dr.');
        return `Welcome ${hasDr ? '' : 'Dr. '}${user.fullName}`;
      } else if (role === 'nurse') {
        const hasNurse = user.fullName.toLowerCase().startsWith('nurse');
        return `Welcome ${hasNurse ? '' : 'Nurse '}${user.fullName}`;
      } else {
        return `Welcome ${user.fullName}`;
      }
    }
    if (role === 'doctor') return 'Welcome Dr. Rajathi';
    if (role === 'nurse') return 'Welcome Nurse One';
    return 'Welcome Admin User';
  };

  const getProfilePhoto = () => {
    if (user?.profilePhoto) {
      return user.profilePhoto;
    }
    return role === 'nurse' 
      ? "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?q=80&w=2070&auto=format&fit=crop" 
      : role === 'doctor' 
        ? "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?q=80&w=2070&auto=format&fit=crop" 
        : "https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=1964&auto=format&fit=crop";
  };

  return (
    <header className={`h-20 flex items-center justify-between px-4 md:px-8 border-b backdrop-blur-md relative z-10 
      ${isLight ? 'bg-white/40 border-slate-200' : 'bg-slate-900/40 border-white/5'}`}
    >
      <div className="flex items-center gap-4">
        <button 
          onClick={toggleSidebar}
          className={`lg:hidden p-2 rounded-lg ${isLight ? 'hover:bg-slate-200 text-slate-600' : 'hover:bg-white/10 text-slate-300'}`}
        >
          <Menu className="w-5 h-5" />
        </button>
        
        <div className="flex flex-col">
          <h2 className={`font-display text-lg md:text-xl font-bold ${isLight ? 'text-slate-800' : 'text-white'}`}>
            {getWelcomeText()}
          </h2>
          <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'} mt-0.5`}>
            {getGreeting()} • {format(time, 'EEEE, dd MMM yyyy • hh:mm:ss a')}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-4 md:gap-6">
        <div className={`hidden md:flex items-center gap-2 px-4 py-2 rounded-full border transition-colors
          ${isLight ? 'bg-white/60 border-slate-200 focus-within:border-cyan-500' : 'bg-slate-900/50 border-white/10 focus-within:border-cyan-500/50'}`}
        >
          <Search className={`w-4 h-4 ${isLight ? 'text-slate-400' : 'text-slate-500'}`} />
          <input 
            type="text" 
            placeholder="Search patient, medicine..." 
            className={`bg-transparent text-sm w-48 focus:outline-none ${isLight ? 'text-slate-800 placeholder:text-slate-400' : 'text-white placeholder:text-slate-500'}`}
          />
        </div>

        <div className="flex items-center gap-3">
          <button className={`relative p-2 rounded-full transition-colors ${isLight ? 'hover:bg-slate-200 text-slate-600' : 'hover:bg-white/10 text-slate-300'}`}>
            <Bell className="w-5 h-5" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 border border-slate-900"></span>
          </button>
          
          <div className="h-8 w-px bg-white/10 mx-1 hidden md:block"></div>

          <div className="flex flex-col items-end hidden sm:flex">
            <span className={`text-sm font-bold ${isLight ? 'text-slate-800' : 'text-white'}`}>
              {user?.fullName || (role === 'doctor' ? 'Dr. Sulaiman' : role === 'nurse' ? 'Nurse Saranya' : 'Admin User')}
            </span>
            <span className={`text-[10px] ${isLight ? 'text-cyan-600' : 'text-cyan-400'}`}>Last login: {format(new Date(time.getTime() - 86400000), 'dd MMM, hh:mm a')}</span>
          </div>
          
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-cyan-500 to-blue-600 p-[2px]">
            <img 
              src={getProfilePhoto()} 
              alt="Profile" 
              className="w-full h-full object-cover rounded-full border-2 border-slate-900"
            />
          </div>
        </div>

        <div className="relative -ml-4 z-50 transform scale-90 translate-y-2 opacity-0 lg:opacity-100 lg:translate-y-0 lg:static">
          <ThemeSwitcher theme={theme} setTheme={setTheme} className="static ml-4" />
        </div>
      </div>
    </header>
  );
}
