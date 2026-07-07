import React, { useState, useEffect } from 'react';
import { clsx } from 'clsx';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { DashboardHome } from '../views/DashboardHome';
import { MedicinesView } from '../views/MedicinesView';
import { BillingView } from '../views/BillingView';
import { NursesView } from '../views/NursesView';
import { ReportsView } from '../views/ReportsView';
import { StocksView } from '../views/StocksView';
import { StockReportView } from '../views/StockReportView';
import { SettingsView } from '../views/SettingsView';
import { AttendanceView } from '../views/AttendanceView';
import type { Theme, DashboardView, Role } from '../types';

interface DashboardLayoutProps {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  role: Role;
  user: any;
  onUserUpdate: (newUser: any) => void;
  onLogout: () => void;
}

export function DashboardLayout({ theme, setTheme, role, user, onUserUpdate, onLogout }: DashboardLayoutProps) {
  const [currentView, setCurrentView] = useState<DashboardView>('overview');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
      if (window.innerWidth < 768) {
        setIsSidebarOpen(false);
      } else {
        setIsSidebarOpen(true);
      }
    };
    
    // Initial check
    handleResize();
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isLight = theme === 'white';

  const renderView = () => {
    switch (currentView) {
      case 'overview': return <DashboardHome theme={theme} role={role} user={user} />;
      case 'medicines': return <MedicinesView theme={theme} role={role} user={user} />;
      case 'billing': return <BillingView theme={theme} role={role} user={user} />;
      case 'nurses': return <NursesView theme={theme} role={role} />;
      case 'attendance': return <AttendanceView theme={theme} role={role} user={user} />;
      case 'reports': return <ReportsView theme={theme} />;
      case 'stocks': return <StocksView theme={theme} role={role} user={user} />;
      case 'stock_report': return (role === 'admin' || role === 'doctor') ? <StockReportView theme={theme} role={role} /> : <AccessDenied theme={theme} />;
      case 'settings': return <SettingsView theme={theme} role={role} user={user} onUserUpdate={onUserUpdate} />;
      default: return <DashboardHome theme={theme} role={role} user={user} />;
    }
  };

  const AccessDenied = ({ theme }: { theme: Theme }) => {
    const isLight = theme === 'white';
    return (
      <div className="flex flex-col items-center justify-center h-full p-4">
        <div className={clsx("p-8 rounded-3xl border backdrop-blur-xl text-center max-w-md w-full", 
          isLight ? "bg-white border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
        )}>
          <div className="w-16 h-16 rounded-2xl bg-rose-500/20 text-rose-500 flex items-center justify-center mx-auto mb-4">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
          </div>
          <h2 className={clsx("text-2xl font-bold font-display mb-2", isLight ? "text-black" : "text-white")}>Access Denied</h2>
          <p className={clsx("text-sm font-medium", isLight ? "text-black" : "text-slate-400")}>Access Denied. You do not have permission to access this page.</p>
        </div>
      </div>
    );
  };

  return (
    <div className="flex w-full h-screen overflow-hidden relative">
      <div className={clsx(
        "transition-all duration-300 z-30 shrink-0",
        isMobile ? "absolute h-full" : "relative h-full",
        isMobile && !isSidebarOpen ? "-translate-x-full" : "translate-x-0"
      )}>
        <Sidebar 
          currentView={currentView} 
          setCurrentView={(v) => {
             setCurrentView(v);
             if (isMobile) setIsSidebarOpen(false);
          }} 
          onLogout={onLogout} 
          theme={theme}
          role={role}
          isOpen={isMobile ? true : isSidebarOpen}
          setIsOpen={setIsSidebarOpen}
          user={user}
          isMobile={isMobile}
        />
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
          theme={theme} 
          setTheme={setTheme} 
          role={role}
          user={user}
          toggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          onUserUpdate={onUserUpdate}
          onLogout={onLogout}
        />
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 scroll-smooth pb-20">
          <div className="max-w-[1600px] mx-auto w-full h-full">
            {renderView()}
          </div>
        </main>
      </div>
    </div>
  );
}
