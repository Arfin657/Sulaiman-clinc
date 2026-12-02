import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, LogOut, Users, Activity, Settings, LayoutDashboard, 
  Pill, FileText, HeartPulse, UserPlus, FileBarChart, Sun, Moon, Palette, Droplet, Zap
} from 'lucide-react';
import { clsx } from 'clsx';
import type { Theme } from '../types';
import { useTheme } from '../context/ThemeContext';

import { AdminDashboard } from './admin/AdminDashboard';
import { AdminMedicines } from './admin/AdminMedicines';
import { AdminUsersList } from './admin/AdminUsersList';

import { BillingView } from './BillingView';
import { ReportsView } from './ReportsView';
import { SettingsView } from './SettingsView';
import { Header } from '../components/Header';
import { ThemeSwitcher } from '../components/ThemeSwitcher';
import { NursesView } from './NursesView';
import { StocksView } from './StocksView';
import { StockReportView } from './StockReportView';
import { getThemeClasses } from '../utils/theme';

// Mock components for other sections (in a real app, these would be split out like Dashboard/Medicines)
const ComingSoon = ({ title, theme }: { title: string, theme: string }) => (
  <div className="flex flex-col items-center justify-center p-20 text-slate-500">
    <FileText className="w-16 h-16 mb-4 opacity-50" />
    <h2 className="text-xl font-bold uppercase tracking-widest">{title} Module</h2>
    <p className="mt-2 text-sm">This module is under construction.</p>
  </div>
);

function ManageStaffView({ adminTheme }: { adminTheme: Theme }) {
  const [selectedRole, setSelectedRole] = useState<'Doctor' | 'Nurse' | 'Admin'>('Doctor');
  const isLight = adminTheme === 'white';
  
  return (
    <div className="space-y-6">
      <div className={clsx("p-6 rounded-2xl border backdrop-blur-xl flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all duration-300",
        isLight ? "bg-white border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
      )}>
        <div>
          <h2 className={clsx("text-2xl font-bold font-display tracking-tight", isLight ? "text-black" : "text-white")}>
            Manage Clinic Staff Profiles
          </h2>
          <p className={clsx("text-sm mt-1", isLight ? "text-black" : "text-slate-400")}>
            Add, update, or delete profiles, and securely view login credentials for all Nurses, Doctors, and Admins.
          </p>
        </div>
        
        {/* Toggle between roles style */}
        <div className="flex bg-slate-800/10 p-1.5 rounded-xl border border-slate-700/20 shadow-inner self-start md:self-auto">
          <button 
            type="button"
            onClick={() => setSelectedRole('Doctor')}
            className={clsx("px-5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all", 
              selectedRole === 'Doctor' 
                ? (isLight ? "bg-blue-600 text-white shadow-lg" : "bg-blue-600 text-white shadow-lg shadow-blue-500/20")
                : (isLight ? "text-black hover:text-slate-900" : "text-slate-400 hover:text-white")
            )}
          >
            Doctors List
          </button>
          <button 
            type="button"
            onClick={() => setSelectedRole('Nurse')}
            className={clsx("px-5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all", 
              selectedRole === 'Nurse' 
                ? (isLight ? "bg-blue-600 text-white shadow-lg" : "bg-blue-600 text-white shadow-lg shadow-blue-500/20")
                : (isLight ? "text-black hover:text-slate-900" : "text-slate-400 hover:text-white")
            )}
          >
            Nurses List
          </button>
          <button 
            type="button"
            onClick={() => setSelectedRole('Admin')}
            className={clsx("px-5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all", 
              selectedRole === 'Admin' 
                ? (isLight ? "bg-blue-600 text-white shadow-lg" : "bg-blue-600 text-white shadow-lg shadow-blue-500/20")
                : (isLight ? "text-black hover:text-slate-900" : "text-slate-400 hover:text-white")
            )}
          >
            Admins List
          </button>
        </div>
      </div>

      <AdminUsersList themeName={adminTheme} roleName={selectedRole} />
    </div>
  );
}

function HideOldManageStaffView() {
  const selectedRole = 'Doctor' as any;
  const adminTheme = 'dark' as any;
  return (
    <div>
      <AdminUsersList themeName={adminTheme} roleName={selectedRole} />
    </div>
  );
}

type AdminTheme = Theme;

interface AdminPortalProps {
  theme: Theme; 
  isLoginMode?: boolean;
  onLoginSuccess?: () => void;
  onLogoutSuccess?: () => void;
}

export function AdminPortal({ theme: externalTheme, isLoginMode = false, onLoginSuccess, onLogoutSuccess }: AdminPortalProps) {
  const { logoUrl, setTheme: setGlobalTheme } = useTheme();
  const [adminTheme, setAdminTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem('clinic_admin_theme');
    if (saved && saved !== 'light') return saved as Theme;
    return 'navy';
  });

  useEffect(() => {
    setGlobalTheme(adminTheme);
  }, [adminTheme, setGlobalTheme]);

  const isLight = adminTheme === 'white';
  
  const [authState, setAuthState] = useState<'login' | 'authenticated'>(
    isLoginMode ? 'login' : 'authenticated'
  );

  useEffect(() => {
    setAuthState(isLoginMode ? 'login' : 'authenticated');
  }, [isLoginMode]);
  const [adminUsername, setAdminUsername] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [error, setError] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('expired') === 'true') {
        return "Your session has expired. Please log in again.";
      }
    } catch (e) {}
    return '';
  });
  
  const [activeTab, setActiveTab] = useState('dashboard');
  const [lastLogoutStr, setLastLogoutStr] = useState<Date | null>(null);

  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 1024);
      if (window.innerWidth < 1024) {
        setIsSidebarOpen(false);
      } else {
        setIsSidebarOpen(true);
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const [rememberDevice, setRememberDevice] = useState(false);
  const [adminUser, setAdminUser] = useState<any>(() => {
    try {
      const saved = localStorage.getItem('clinic_admin_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (authState === 'authenticated') {
      if (adminUser?.lastLogout) {
        setLastLogoutStr(new Date(adminUser.lastLogout));
      } else {
        setLastLogoutStr(null);
      }
    }
  }, [authState, adminUser]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!adminUsername.trim() || !adminPassword.trim()) {
      setError("Invalid User ID or Password.");
      return;
    }

    if (!rememberDevice) {
      setError("Please select Remember My Device");
      return;
    }

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: adminUsername.trim(), password: adminPassword, portal: 'admin', selectedRole: 'Admin' })
      });
      const data = await res.json();
      if (res.ok) {
        if (data.token) {
          localStorage.setItem('auth_token', data.token);
        }
        localStorage.setItem('admin_session', 'true');
        localStorage.setItem('clinic_admin_user', JSON.stringify(data.user));
        if (data.user.themePreference) {
          setAdminTheme(data.user.themePreference);
          localStorage.setItem('clinic_admin_theme', data.user.themePreference);
        }
        if (rememberDevice) {
           localStorage.setItem('clinic_admin_remember', 'true');
        }
        
        if (onLoginSuccess) {
          onLoginSuccess();
        } else {
          try {
            window.history.pushState(null, '', '/admin-dashboard');
            window.dispatchEvent(new Event('popstate'));
          } catch (e) {
            window.location.href = '/admin-dashboard';
          }
        }
      } else {
        setError(data.error || "Invalid User ID or Password.");
      }
    } catch(err) {
      setError("Invalid User ID or Password.");
    }
  };

  const handleLogout = async () => {
    try {
       const userStr = localStorage.getItem('clinic_admin_user');
       if (userStr) {
         const usr = JSON.parse(userStr);
         await fetch('/api/auth/logout', {
           method: 'POST',
           headers: { 'Content-Type': 'application/json' },
           body: JSON.stringify({ id: usr.id, role: 'Admin' })
         });
       }
    } catch(e) {}
    localStorage.removeItem('auth_token');
    localStorage.removeItem('admin_session');
    localStorage.removeItem('clinic_admin_user');
    if (onLogoutSuccess) {
      onLogoutSuccess();
    } else {
      try {
        window.history.pushState(null, '', '/admin-login');
        window.dispatchEvent(new Event('popstate'));
      } catch (e) {
        window.location.href = '/admin-login';
      }
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return 'Good Morning';
    if (hour >= 12 && hour < 17) return 'Good Afternoon';
    if (hour >= 17 && hour < 21) return 'Good Evening';
    return 'Good Night';
  };

  const [currentTime, setCurrentTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const themeConfig: Record<string, { bg: string, text: string, sidebar: string, header: string, active: string, bgGradient?: string }> = {
    light: { bg: 'bg-sky-50', text: 'text-sky-900', sidebar: 'bg-sky-100 border-sky-200', header: 'bg-sky-100 border-sky-200', active: 'bg-sky-200 text-sky-900', bgGradient: 'from-sky-100 to-sky-50' },
    navy: { bg: 'bg-slate-950', text: 'text-white', sidebar: 'bg-slate-900 border-slate-800', header: 'bg-slate-900 border-slate-800', active: 'bg-slate-800 text-white', bgGradient: 'from-transparent to-slate-950/90' },
    black: { bg: 'bg-black', text: 'text-white', sidebar: 'bg-zinc-950 border-zinc-900', header: 'bg-zinc-950 border-zinc-900', active: 'bg-zinc-900 text-white', bgGradient: 'from-transparent to-black' },
    white: { bg: 'bg-white', text: 'text-slate-900', sidebar: 'bg-slate-50 border-slate-200', header: 'bg-slate-50 border-slate-200', active: 'bg-slate-100 text-slate-900', bgGradient: 'from-slate-100/50 to-white/95' },
  };

  if (authState === 'login') {
    const themeStyles = getThemeClasses(adminTheme);

    return (
      <div className={`min-h-screen relative flex flex-col overflow-y-auto overflow-x-hidden ${themeStyles.headerBg} transition-colors duration-300`}>
        <div className="absolute top-4 right-4 z-50">
          <ThemeSwitcher 
            theme={adminTheme} 
            setTheme={(newTheme) => { setAdminTheme(newTheme); localStorage.setItem('clinic_admin_theme', newTheme); }} 
            isLight={adminTheme === 'white'} 
          />
        </div>
        <div className="flex-1 relative flex items-center justify-center p-4">
          <div className="w-full max-w-md relative z-10 mx-auto">
          
          <div className={`p-6 md:p-10 rounded-[2rem] shadow-2xl relative overflow-hidden border ${themeStyles.sidebarBg}`}>
             {/* Decorative top border */}
             <div className={`absolute top-0 left-0 right-0 h-1 bg-theme-primary`}></div>
             
             {/* Logo Section */}
             <div className="flex flex-col items-center justify-center mb-6">
                <img 
                  src={logoUrl} 
                  alt="Sulaiman Clinic Logo" 
                  referrerPolicy="no-referrer"
                  className="w-[60px] h-[60px] md:w-[80px] md:h-[80px] object-contain mb-4" 
                  onError={(e) => { e.currentTarget.src = "/api/logo/image"; }}
                />
                <h1 className={`text-2xl font-bold tracking-wider ${themeStyles.headerText}`}>SULAIMAN CLINIC</h1>
             </div>
             
             <div className="text-center mb-6">
                <h2 className={`text-2xl font-bold ${themeStyles.headerText}`}>Welcome Back</h2>
                <p className={`text-sm mt-1 ${themeStyles.sidebarText}`}>Login to continue as Admin</p>
             </div>
             
             {error && (
               <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 flex items-start gap-3">
                 <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-red-400 mt-0.5 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                 </svg>
                 <div className="text-red-400 text-sm font-medium leading-tight">{error}</div>
               </div>
             )}
            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label className={`block text-xs font-medium tracking-wider mb-2 uppercase ${themeStyles.sidebarText}`}>User ID</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 ${themeStyles.sidebarText} opacity-70`} viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <input required type="text" value={adminUsername} onChange={(e) => setAdminUsername(e.target.value)} className={`w-full bg-theme-header-bg border-theme-sidebar-border rounded-xl pl-11 pr-4 py-3.5 ${themeStyles.headerText} focus:outline-none ${themeStyles.ring} transition-all font-medium placeholder:opacity-50`} placeholder="Enter User ID" />
                </div>
              </div>
              <div>
                <label className={`block text-xs font-medium tracking-wider mb-2 uppercase ${themeStyles.sidebarText}`}>Password</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 ${themeStyles.sidebarText} opacity-70`} viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <input required type="password" value={adminPassword} onChange={(e) => setAdminPassword(e.target.value)} className={`w-full bg-theme-header-bg border-theme-sidebar-border rounded-xl pl-11 pr-4 py-3.5 ${themeStyles.headerText} focus:outline-none ${themeStyles.ring} transition-all font-medium placeholder:opacity-50`} placeholder="Enter Password" />
                </div>
              </div>
              
              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-2.5">
                  <input 
                    type="checkbox" 
                    id="rememberDevice" 
                    checked={rememberDevice}
                    onChange={(e) => setRememberDevice(e.target.checked)}
                    className={`w-4 h-4 rounded border-theme-sidebar-border bg-theme-header-bg text-theme-primary cursor-pointer ${themeStyles.ring}`} 
                  />
                  <label htmlFor="rememberDevice" className={`text-sm ${themeStyles.sidebarText} font-medium select-none cursor-pointer`}>
                    Remember My Device
                  </label>
                </div>
              </div>

              <div className="flex flex-col gap-4 mt-6 pt-2">
                <button type="submit" className={`w-full ${themeStyles.primaryBg} font-medium text-base py-3.5 rounded-xl transition-all active:scale-[0.98]`}>
                  Secure Login
                </button>
              </div>
            </form>
            <div className={`mt-8 pt-6 flex items-center justify-center border-t border-theme-sidebar-border`}>
               <a href="/staff-login" className={`flex items-center gap-2 text-xs ${themeStyles.sidebarText} hover:opacity-80 font-bold uppercase tracking-wider transition-colors`}>
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                  </svg>
                  Switch to Staff Portal
               </a>
            </div>
          </div>
        </div>
      </div>
     </div>
    );
  }

  // --- Authenticated Layout ---

  const currentTheme = themeConfig[adminTheme] || themeConfig.light;

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'medicines', label: 'Medicines', icon: Pill },
    { id: 'billing', label: 'Billing', icon: FileText },
    { id: 'stocks', label: 'Stocks', icon: Pill },
    { id: 'stock_report', label: 'Stock Report', icon: FileBarChart },
    { id: 'staff', label: 'Manage Staff', icon: Users },
    { id: 'nurses', label: 'Nurses Directory', icon: UserPlus },
    { id: 'reports', label: 'Reports', icon: FileBarChart },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className={`flex w-full h-screen overflow-hidden relative ${currentTheme.bg} ${currentTheme.text} font-sans transition-colors duration-300`}>
      <div className={clsx(
        "transition-all duration-300 z-30 shrink-0",
        isMobile ? "absolute h-full" : "relative h-full",
        isMobile && !isSidebarOpen ? "-translate-x-full" : "translate-x-0"
      )}>
        <div className={clsx(
          "h-screen flex flex-col backdrop-blur-2xl border-r transition-all duration-300 relative z-20 w-64",
          currentTheme.sidebar,
          isLight ? "text-black" : "text-white"
        )}>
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
              <div className="flex flex-col whitespace-nowrap">
                <span className={clsx("font-display font-bold text-sm tracking-widest", isLight ? "text-blue-900" : "text-white")}>SULAIMAN</span>
                <span className={clsx("text-[10px] font-bold tracking-[0.2em] uppercase opacity-75", isLight ? "text-black" : "text-white")}>CLINIC</span>
              </div>
            </div>
            
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className={`absolute -right-3 top-6 w-6 h-6 rounded-full border flex items-center justify-center backdrop-blur-md transition-colors ${isMobile ? 'hidden' : ''} bg-white border-slate-200 text-slate-500 hover:text-slate-800 shadow-sm`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4"><path d="m15 18-6-6 6-6"/></svg>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto py-6 px-3 flex flex-col gap-2 custom-scrollbar">
            {menuItems.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  if (isMobile) setIsSidebarOpen(false);
                }}
                className={clsx(
                  "flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 group w-full",
                  activeTab === item.id 
                    ? currentTheme.active
                    : "hover:bg-black/5 dark:hover:bg-white/5 hover:text-inherit opacity-80 hover:opacity-100"
                )}
              >
                <div className={clsx("shrink-0", activeTab === item.id ? "" : "opacity-70 group-hover:opacity-100")}>
                  <item.icon className="w-5 h-5" />
                </div>
                <span className="text-sm font-medium whitespace-nowrap">{item.label}</span>
              </button>
            ))}
          </div>

          <div className="p-4 border-t border-black/5 dark:border-white/5 flex flex-col gap-2">
            {lastLogoutStr && (
              <div className={`p-3 rounded-xl bg-black/5 dark:bg-white/5 flex flex-col mb-2`}>
                <span className={`text-[10px] font-bold uppercase tracking-wider mb-1 opacity-70`}>Last Logout Date:</span>
                <span className={`text-xs font-mono mb-2`}>
                   {lastLogoutStr.toLocaleDateString('en-GB')}
                </span>
                <span className={`text-[10px] font-bold uppercase tracking-wider mb-1 opacity-70`}>Last Logout Time:</span>
                <span className={`text-xs font-mono`}>
                   {lastLogoutStr.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}
                </span>
              </div>
            )}
            <button
              onClick={handleLogout}
              className={clsx(
                "flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 group w-full hover:bg-red-50 hover:text-red-600 text-red-500"
              )}
            >
              <LogOut className="w-5 h-5 shrink-0 opacity-80 group-hover:opacity-100" />
              <span className="text-sm font-medium whitespace-nowrap">Logout</span>
            </button>
          </div>
        </div>
      </div>
      
      {/* Mobile Overlay */}
      {isMobile && isSidebarOpen && (
        <div 
          className="absolute inset-0 bg-black/50 z-20 backdrop-blur-sm"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}
      
      <div className="flex-1 flex flex-col h-screen overflow-hidden relative z-10 w-full min-w-0">
        <Header 
          theme={adminTheme} 
          setTheme={(newTheme) => { setAdminTheme(newTheme); localStorage.setItem('clinic_admin_theme', newTheme); }} 
          role="Admin"
          user={adminUser || { fullName: 'System Administrator', profilePhoto: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=150&h=150&fit=crop&crop=faces&auto=format&q=80" }}
          onUserUpdate={(newUserData) => {
            setAdminUser(newUserData);
            localStorage.setItem('clinic_admin_user', JSON.stringify(newUserData));
          }}
          toggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          onLogout={handleLogout}
          isLogin={false}
        />
        
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 scroll-smooth pb-20">
          <div className="max-w-[1600px] mx-auto w-full h-full">
            {activeTab === 'dashboard' && <AdminDashboard themeName={adminTheme} />}
            {activeTab === 'medicines' && <AdminMedicines themeName={adminTheme} user={adminUser || { id: 1, role: 'admin', fullName: 'Super Admin' }} />}
            {activeTab === 'staff' && <ManageStaffView adminTheme={adminTheme} />}
            {activeTab === 'nurses' && <NursesView theme={adminTheme} role="admin" />}
            {activeTab === 'billing' && <BillingView theme={adminTheme} role="admin" user={adminUser || { id: 1, role: 'admin', fullName: 'Super Admin' }} />}
            {activeTab === 'reports' && <ReportsView theme={adminTheme} />}
            {activeTab === 'stocks' && <StocksView theme={adminTheme} role="admin" user={adminUser || { id: 1, role: 'admin', fullName: 'Super Admin' }} />}
            {activeTab === 'stock_report' && <StockReportView theme={adminTheme} role="admin" />}
            {activeTab === 'settings' && <SettingsView theme={adminTheme} role="admin" user={adminUser || { id: 1, role: 'admin', fullName: 'Super Admin' }} onUserUpdate={(updated) => { setAdminUser(updated); localStorage.setItem('clinic_admin_user', JSON.stringify(updated)); }} setTheme={(newTheme) => { setAdminTheme(newTheme); localStorage.setItem('clinic_admin_theme', newTheme); }} />}
            {activeTab !== 'dashboard' && activeTab !== 'medicines' && activeTab !== 'staff' && activeTab !== 'nurses' && activeTab !== 'billing' && activeTab !== 'reports' && activeTab !== 'stocks' && activeTab !== 'stock_report' && activeTab !== 'settings' && (
              <ComingSoon title={activeTab} theme={adminTheme} />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
 
