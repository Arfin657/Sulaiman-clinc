import React from 'react';
import { format } from 'date-fns';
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
import { getThemeClasses } from '../utils/theme';
import { useTheme } from '../context/ThemeContext';

interface SidebarProps {
  currentView: DashboardView;
  setCurrentView: (view: DashboardView) => void;
  onLogout: () => void;
  theme: Theme;
  role: Role;
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  user?: any;
  isMobile?: boolean;
}

export function Sidebar({ currentView, setCurrentView, onLogout, theme, role, isOpen, setIsOpen, user, isMobile }: SidebarProps) {
  const { logoUrl } = useTheme();
  const themeStyles = getThemeClasses(theme);

  const allMenuItems: { id: DashboardView, label: string, icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
    { id: 'medicines', label: 'Medicines', icon: <Pill className="w-5 h-5" /> },
    { id: 'billing', label: 'Billing', icon: <FileText className="w-5 h-5" /> },
    { id: 'reports', label: 'Reports', icon: <BarChart3 className="w-5 h-5" /> },
    { id: 'stocks', label: 'Stocks', icon: <Pill className="w-5 h-5" /> },
    { id: 'stock_report', label: 'Stock Report', icon: <BarChart3 className="w-5 h-5" /> },
    { id: 'nurses', label: 'Nurse Details', icon: <Users className="w-5 h-5" /> },
    { id: 'attendance', label: 'Attendance', icon: <CalendarCheck className="w-5 h-5" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-5 h-5" /> },
  ];

  const menuItems = allMenuItems.filter(item => {
    if (role === 'doctor') {
      return ['overview', 'medicines', 'billing', 'reports', 'stocks', 'stock_report', 'nurses', 'attendance', 'settings'].includes(item.id);
    }
    if (role === 'nurse') {
      return ['overview', 'medicines', 'billing', 'reports', 'stocks', 'attendance', 'settings'].includes(item.id);
    }
    return true; // admin sees all
  });

  return (
    <div 
      className={clsx(
        "h-screen flex flex-col backdrop-blur-2xl border-r transition-all duration-300 relative z-20",
        isOpen ? "w-64" : "w-20",
        themeStyles.sidebarBg,
        themeStyles.sidebarText
      )}
    >
      <div className="h-20 flex items-center justify-between px-4 border-b border-black/5 dark:border-white/5">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-lg bg-white/10 p-1">
             <img 
               src={logoUrl} 
               alt="Sulaiman Clinic Logo" 
               referrerPolicy="no-referrer"
               className="w-full h-full object-contain" 
               onError={(e) => { e.currentTarget.src = "/api/logo/image"; }}
             />
          </div>
          {isOpen && (
            <div className="flex flex-col whitespace-nowrap">
              <span className={clsx("font-display font-bold text-sm tracking-widest", themeStyles.headerText)}>SULAIMAN</span>
              <span className={clsx("text-[10px] font-bold tracking-[0.2em] uppercase opacity-75", themeStyles.primaryText)}>CLINIC</span>
            </div>
          )}
        </div>
        
        <button 
          onClick={() => setIsOpen(!isOpen)}
          className={`absolute -right-3 top-6 w-6 h-6 rounded-full border flex items-center justify-center backdrop-blur-md transition-colors ${isMobile ? 'hidden' : ''} bg-white border-slate-200 text-slate-500 hover:text-slate-800 shadow-sm`}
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
                ? themeStyles.activeMenuBg
                : "hover:bg-black/5 hover:text-inherit opacity-80 hover:opacity-100"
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

      <div className="p-4 border-t border-black/5 dark:border-white/5 flex flex-col gap-2">
        {isOpen && user && user.lastLogout && (
           <div className={`p-3 rounded-xl bg-black/5 dark:bg-white/5 flex flex-col mb-2`}>
             <span className={`text-[10px] font-bold uppercase tracking-wider mb-1 opacity-70`}>Last Logout Date:</span>
             <span className={`text-xs font-mono mb-2`}>
                {format(new Date(user.lastLogout), 'dd/MM/yyyy')}
             </span>
             <span className={`text-[10px] font-bold uppercase tracking-wider mb-1 opacity-70`}>Last Logout Time:</span>
             <span className={`text-xs font-mono`}>
                {format(new Date(user.lastLogout), 'hh:mm a')}
             </span>
           </div>
        )}
        <button
          onClick={onLogout}
          className={clsx(
            "flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 group w-full hover:bg-red-50 hover:text-red-600 text-red-500"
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
