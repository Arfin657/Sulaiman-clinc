import React from 'react';
import { 
  LayoutDashboard, 
  Pill, 
  FileText, 
  Users, 
  CalendarCheck, 
  BarChart3, 
  Settings, 
  Activity, 
  LogOut,
  ChevronLeft,
  ChevronRight,
  Stethoscope
} from 'lucide-react';
import { clsx } from 'clsx';
import type { DashboardView, Theme, Role } from '../types';

interface SidebarProps {
  currentView: DashboardView;
  setCurrentView: (view: DashboardView) => void;
  onLogout: () => void;
  theme: Theme;
  role: Role;
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
}

export function Sidebar({ currentView, setCurrentView, onLogout, theme, role, isOpen, setIsOpen }: SidebarProps) {
  const isLight = theme === 'light';

  const allMenuItems: { id: DashboardView, label: string, icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
    { id: 'medicines', label: 'Medicines', icon: <Pill className="w-5 h-5" /> },
    { id: 'billing', label: 'Billing', icon: <FileText className="w-5 h-5" /> },
    { id: 'nurses', label: 'Nurse Details', icon: <Users className="w-5 h-5" /> },
    { id: 'attendance', label: 'Attendance', icon: <CalendarCheck className="w-5 h-5" /> },
    { id: 'reports', label: 'Reports', icon: <BarChart3 className="w-5 h-5" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-5 h-5" /> },
    { id: 'activity', label: 'Activity Logs', icon: <Activity className="w-5 h-5" /> },
  ];

  const menuItems = allMenuItems.filter(item => {
    if (role === 'doctor') {
      return ['overview', 'medicines', 'billing', 'nurses', 'reports', 'settings'].includes(item.id);
    }
    if (role === 'nurse') {
      return ['overview', 'medicines', 'billing', 'attendance', 'reports', 'settings'].includes(item.id);
    }
    return true; // admin sees all
  });

  return (
    <div 
      className={clsx(
        "h-screen flex flex-col backdrop-blur-2xl border-r transition-all duration-300 relative z-20",
        isOpen ? "w-64" : "w-20",
        isLight ? "bg-white/70 border-slate-200" : "bg-white/5 border-white/10"
      )}
    >
      <div className="h-20 flex items-center justify-between px-4 border-b border-white/5">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="w-10 h-10 rounded-xl bg-cyan-500 text-white flex items-center justify-center shrink-0 shadow-lg shadow-cyan-500/20">
            <Stethoscope className="w-6 h-6" />
          </div>
          {isOpen && (
            <div className="flex flex-col whitespace-nowrap">
              <span className={`font-display font-bold text-sm tracking-widest ${isLight ? 'text-slate-800' : 'text-white'}`}>SULAIMAN</span>
              <span className={`text-[9px] font-bold tracking-[0.2em] ${isLight ? 'text-cyan-600' : 'text-cyan-400'} uppercase`}>CLINIC SYSTEM</span>
            </div>
          )}
        </div>
        
        <button 
          onClick={() => setIsOpen(!isOpen)}
          className={`absolute -right-3 top-6 w-6 h-6 rounded-full border flex items-center justify-center backdrop-blur-md transition-colors 
            ${isLight ? 'bg-white border-slate-200 text-slate-500 hover:text-slate-800' : 'bg-slate-800 border-white/10 text-slate-400 hover:text-white'}`}
        >
          {isOpen ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto py-6 px-3 flex flex-col gap-2 sidebar-scroll">
        {menuItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setCurrentView(item.id)}
            className={clsx(
              "flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 group w-full",
              currentView === item.id 
                ? (isLight ? "bg-cyan-50 text-cyan-700 shadow-sm" : "bg-cyan-500/10 text-cyan-400 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.1)] border border-cyan-500/20")
                : (isLight ? "text-slate-600 hover:bg-slate-100" : "text-slate-400 hover:bg-white/5 hover:text-slate-200")
            )}
            title={!isOpen ? item.label : undefined}
          >
            <div className={clsx("shrink-0", currentView === item.id ? "" : "opacity-70 group-hover:opacity-100")}>
              {item.icon}
            </div>
            {isOpen && (
              <span className="text-sm font-medium whitespace-nowrap">{item.label}</span>
            )}
          </button>
        ))}
      </div>

      <div className="p-4 border-t border-white/5">
        <button
          onClick={onLogout}
          className={clsx(
            "flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 group w-full",
            isLight ? "text-red-600 hover:bg-red-50" : "text-rose-400 hover:bg-rose-500/10"
          )}
          title={!isOpen ? "Logout" : undefined}
        >
          <LogOut className="w-5 h-5 shrink-0 opacity-80 group-hover:opacity-100" />
          {isOpen && <span className="text-sm font-medium whitespace-nowrap">Logout</span>}
        </button>
      </div>
    </div>
  );
}
