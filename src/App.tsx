import React, { useState, useEffect } from 'react';
import { AnimatePresence } from 'motion/react';
import { clsx } from 'clsx';
import { ThemeSwitcher } from './components/ThemeSwitcher';
import { LeftPanel } from './components/LeftPanel';
import { LoginForm } from './components/LoginForm';
import { DashboardLayout } from './components/DashboardLayout';
import { Header } from './components/Header';
import type { Theme, AppView, Role } from './types';
import { useRealtimeUpdates } from './hooks/useRealtimeUpdates';
import { useTheme } from './context/ThemeContext';

const AdminPortal = React.lazy(() => import('./views/AdminPortal').then(module => ({ default: module.AdminPortal })));

export default function App() {
  const { theme, setTheme } = useTheme();
  const [user, setUser] = useState<any>(() => {
    try {
      const saved = localStorage.getItem('clinic_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [role, setRole] = useState<Role>(() => {
    const saved = localStorage.getItem('clinic_role');
    return (saved?.toLowerCase() as Role) || 'doctor';
  });
  const [appView, setAppView] = useState<AppView>(() => {
    const saved = localStorage.getItem('clinic_user');
    return saved ? 'dashboard' : 'login';
  });

  // Read URL pathname on mount & handle state routing securely
  const [currentPath, setCurrentPath] = useState(() => {
    const path = window.location.pathname;
    const validPaths = ['/admin-login', '/staff-login', '/admin-dashboard', '/doctor-dashboard', '/nurse-dashboard'];
    if (validPaths.includes(path)) {
      return path;
    }
    // Default fallback redirects to staff-login instantly
    try {
      window.history.replaceState(null, '', '/staff-login');
    } catch (e) {
      // Quietly handle iframe sandbox history block
    }
    return '/staff-login';
  });

  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;
      const validPaths = ['/admin-login', '/staff-login', '/admin-dashboard', '/doctor-dashboard', '/nurse-dashboard'];
      if (validPaths.includes(path)) {
        setCurrentPath(path);
      }
    };
    
    const applyLockdownStatus = () => {
      const isLocked = localStorage.getItem('clinic_lockdown') === 'true';
      if (isLocked && currentPath !== '/admin-dashboard' && user) {
        handleLogout();
      }
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('storage', applyLockdownStatus);
    
    // Check on mount as well
    applyLockdownStatus();
    
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('storage', applyLockdownStatus);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, currentPath]);

  // Keep currently logged-in user profile updated with any edits done by Administrator
  useEffect(() => {
    if (!user || !user.id || currentPath.includes('/admin-login') || currentPath.includes('/admin-dashboard')) {
      return;
    }
    
    const syncProfile = async () => {
      try {
        const response = await fetch('/api/users');
        if (response.ok) {
          const allUsers = await response.json();
          if (Array.isArray(allUsers)) {
            // Find if current user profile still exists with up to date values
            const updatedUser = allUsers.find((u: any) => u.id === user.id);
            if (updatedUser) {
              // Check if name, age, mobileNumber or role changed
              if (
                updatedUser.fullName !== user.fullName ||
                updatedUser.age !== user.age ||
                updatedUser.mobileNumber !== user.mobileNumber ||
                updatedUser.role.toLowerCase() !== role.toLowerCase()
              ) {
                const merged = { ...user, ...updatedUser };
                setUser(merged);
                localStorage.setItem('clinic_user', JSON.stringify(merged));
                if (updatedUser.role.toLowerCase() !== role.toLowerCase()) {
                  const newRole = updatedUser.role.toLowerCase() as Role;
                  setRole(newRole);
                  localStorage.setItem('clinic_role', newRole);
                  window.location.href = `/${newRole}-dashboard`;
                }
              }
            } else {
              // Profile was deleted, secure logout
              handleLogout();
            }
          }
        }
      } catch (e: any) {
        if (e.message && e.message.includes('Failed to fetch')) return;
        
      }
    };

    syncProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, currentPath, role]);

  useRealtimeUpdates(['users'], () => {
    if (!user || !user.id || currentPath.includes('/admin-login') || currentPath.includes('/admin-dashboard')) {
      return;
    }

    const syncProfile = async () => {
      try {
        const response = await fetch('/api/users');
        if (response.ok) {
          const allUsers = await response.json();
          if (Array.isArray(allUsers)) {
            // Find if current user profile still exists with up to date values
            const updatedUser = allUsers.find((u: any) => u.id === user.id);
            if (updatedUser) {
              // Check if name, age, mobileNumber or role changed
              if (
                updatedUser.fullName !== user.fullName ||
                updatedUser.age !== user.age ||
                updatedUser.mobileNumber !== user.mobileNumber ||
                updatedUser.role.toLowerCase() !== role.toLowerCase()
              ) {
                const merged = { ...user, ...updatedUser };
                setUser(merged);
                localStorage.setItem('clinic_user', JSON.stringify(merged));
                if (updatedUser.role.toLowerCase() !== role.toLowerCase()) {
                  const newRole = updatedUser.role.toLowerCase() as Role;
                  setRole(newRole);
                  localStorage.setItem('clinic_role', newRole);
                  window.location.href = `/${newRole}-dashboard`;
                }
              }
            } else {
              // Profile was deleted, secure logout
              handleLogout();
            }
          }
        }
      } catch (e: any) {
        if (e.message && e.message.includes('Failed to fetch')) return;
        
      }
    };

    syncProfile();
  });

  const navigateTo = (path: '/admin-login' | '/staff-login') => {
    try {
      window.history.pushState(null, '', path);
    } catch (e) {
      // Quietly handle iframe sandbox history block
    }
    setCurrentPath(path);
    setAppView('login');
  };

  const currentPortal = currentPath === '/admin-login' ? 'admin' : 'staff';

  const getThemeBackground = () => {
    switch (theme) {
      case 'white': return 'bg-white';
      case 'cyan': return 'from-cyan-950 via-cyan-900 to-slate-900';
      case 'green': return 'from-green-950 via-green-900 to-slate-900';
      case 'emerald': return 'from-emerald-950 via-emerald-900 to-slate-900';
      case 'purple': return 'from-purple-950 via-fuchsia-900 to-slate-900';
      case 'violet': return 'from-violet-950 via-violet-900 to-slate-900';
      case 'red': return 'from-rose-950 via-red-900 to-slate-900';
      case 'orange': return 'from-orange-950 via-orange-900 to-slate-900';
      case 'yellow': return 'from-yellow-950 via-yellow-900 to-slate-900';
      case 'pink': return 'from-pink-950 via-pink-900 to-slate-900';
      case 'rose': return 'from-rose-950 via-rose-900 to-slate-900';
      case 'teal': return 'from-teal-950 via-teal-900 to-slate-900';
      case 'sky': return 'from-sky-950 via-sky-900 to-slate-900';
      case 'royal': return 'from-indigo-950 via-indigo-900 to-slate-900';
      case 'gradient': return 'from-indigo-600 via-purple-600 to-pink-600';
      case 'black': return 'bg-black';
      case 'navy': return 'from-slate-950 via-[#0f172a] to-cyan-950';
      default: return 'from-blue-600 via-blue-500 to-cyan-500';
    }
  };

  const handleLogout = async () => {
    if (user) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ id: user.id, role })
        });
      } catch (e) {
        
      }
    }
    setUser(null);
    localStorage.removeItem('auth_token');
    localStorage.removeItem('clinic_role');
    localStorage.removeItem('clinic_user');
    window.location.href = '/staff-login';
  };

  const isLight = theme === 'white';

  const AccessDenied = () => (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white font-sans flex-col gap-4 text-center p-6">
      <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center mb-4 border border-red-500/20">
         <div className="w-10 h-10 bg-red-500 rounded-full animate-pulse"></div>
      </div>
      <h1 className="text-3xl font-bold tracking-widest text-red-500 uppercase">Access Denied</h1>
      <p className="text-slate-400">Access Denied. You do not have permission to access this page.</p>
      <button onClick={() => window.location.href = '/staff-login'} className="mt-6 px-6 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-white font-medium transition-colors border border-slate-700">
        Return to Login
      </button>
    </div>
  );

  if (currentPath === '/admin-login') {
    return (
      <React.Suspense fallback={<div className="min-h-screen bg-slate-950 flex justify-center items-center"><div className="w-8 h-8 rounded-full border-b-2 border-cyan-500 animate-spin"></div></div>}>
        <AdminPortal theme={theme} isLoginMode={true} onLoginSuccess={() => setCurrentPath('/admin-dashboard')} />
      </React.Suspense>
    );
  }

  if (currentPath === '/admin-dashboard') {
    if (localStorage.getItem('admin_session') === 'true') {
      return (
        <React.Suspense fallback={<div className="min-h-screen bg-slate-950 flex justify-center items-center"><div className="w-8 h-8 rounded-full border-b-2 border-cyan-500 animate-spin"></div></div>}>
          <AdminPortal theme={theme} isLoginMode={false} onLogoutSuccess={() => setCurrentPath('/admin-login')} />
        </React.Suspense>
      );
    } else {
      window.location.href = '/admin-login';
      return null;
    }
  }

  if (currentPath === '/doctor-dashboard') {
     if (!user) {
       window.location.href = '/staff-login';
       return null;
     } else if (role?.toLowerCase() !== 'doctor') {
       return <AccessDenied />;
     }
  }

  if (currentPath === '/nurse-dashboard') {
     if (!user) {
       window.location.href = '/staff-login';
       return null;
     } else if (role?.toLowerCase() !== 'nurse') {
       return <AccessDenied />;
     }
  }

  return (
    <div className={clsx("min-h-screen w-full flex font-sans overflow-hidden relative bg-theme-header-bg transition-colors duration-300")}>
      {currentPath.includes('-dashboard') ? (
        <DashboardLayout 
          theme={theme} 
          setTheme={setTheme} 
          role={role} 
          user={user}
          onUserUpdate={(newUserData) => {
            setUser(newUserData);
            if (newUserData.themePreference) {
              setTheme(newUserData.themePreference as Theme);
            }
            localStorage.setItem('clinic_user', JSON.stringify(newUserData));
          }}
          onLogout={handleLogout} 
        />
      ) : (
        <div className="w-full flex flex-col min-h-screen overflow-y-auto overflow-x-hidden relative">
          
          <div className="absolute top-4 right-4 z-50">
            <ThemeSwitcher theme={theme} setTheme={setTheme} isLight={isLight} />
          </div>

          <div className="flex-1 relative flex items-center justify-center p-4">
            <div className="w-full max-w-md relative z-10 mx-auto">
              <div className={`w-full p-6 md:p-10 rounded-[2rem] border-theme-sidebar-border border shadow-2xl relative overflow-hidden bg-theme-sidebar-bg`}>
                {/* Decorative top border */}
                <div className={`absolute top-0 left-0 right-0 h-1 bg-theme-primary`}></div>

                <div className="relative z-10 w-full">
                  <AnimatePresence mode="wait">
                    <LoginForm 
                      key="login" 
                      theme={theme} 
                      portal={currentPortal}
                      onLogin={(selectedRole, loggedInUser) => {
                        const normalizedRole = selectedRole.toLowerCase() as Role;
                        setRole(normalizedRole);
                        setUser(loggedInUser);
                        if (loggedInUser.themePreference) {
                          setTheme(loggedInUser.themePreference as Theme);
                        }
                        localStorage.setItem('clinic_role', normalizedRole);
                        localStorage.setItem('clinic_user', JSON.stringify(loggedInUser));
                        const dashPath = `/${normalizedRole === 'admin' ? 'admin' : (normalizedRole === 'doctor' ? 'doctor' : 'nurse')}-dashboard`;
                        try {
                          window.history.pushState(null, '', dashPath);
                        } catch (e) {
                          // Quietly handle iframe sandbox history block
                        }
                        setCurrentPath(dashPath);
                      }} 
                      onSwitchPortal={(p) => navigateTo(p === 'admin' ? '/admin-login' : '/staff-login')}
                    />
                  </AnimatePresence>
                </div>
              </div>
              
              <div className="mt-8 flex items-center justify-center">
                 <button onClick={() => navigateTo('/admin-login')} className="flex items-center gap-2 text-xs text-slate-400 hover:text-cyan-400 font-bold uppercase tracking-wider transition-colors z-20 relative">
                    Switch to Admin Portal
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                    </svg>
                 </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
