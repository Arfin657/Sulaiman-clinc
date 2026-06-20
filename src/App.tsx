import React, { useState, useEffect } from 'react';
import { AnimatePresence } from 'motion/react';
import { ThemeSwitcher } from './components/ThemeSwitcher';
import { LeftPanel } from './components/LeftPanel';
import { LoginForm } from './components/LoginForm';
import { ResetPasswordForm } from './components/ResetPasswordForm';
import { DashboardLayout } from './components/DashboardLayout';
import type { Theme, AppView, Role } from './types';

export default function App() {
  const [theme, setTheme] = useState<Theme>('navy');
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
    return (saved as Role) || 'doctor';
  });
  const [appView, setAppView] = useState<AppView>(() => {
    const saved = localStorage.getItem('clinic_user');
    return saved ? 'dashboard' : 'login';
  });

  // Read URL pathname on mount & handle state routing securely
  const [currentPath, setCurrentPath] = useState(() => {
    const path = window.location.pathname;
    if (path === '/admin-login' || path === '/staff-login') {
      return path;
    }
    // Default fallback redirects to staff-login instantly
    window.history.replaceState(null, '', '/staff-login');
    return '/staff-login';
  });

  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;
      if (path === '/admin-login' || path === '/staff-login') {
        setCurrentPath(path);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = (path: '/admin-login' | '/staff-login') => {
    window.history.pushState(null, '', path);
    setCurrentPath(path);
    setAppView('login');
  };

  const currentPortal = currentPath === '/admin-login' ? 'admin' : 'staff';

  const getThemeBackground = () => {
    switch (theme) {
      case 'light': return 'from-slate-50 via-blue-50 to-cyan-100';
      case 'blue': return 'from-blue-950 via-blue-900 to-indigo-950';
      case 'green': return 'from-teal-950 via-emerald-900 to-slate-900';
      case 'purple': return 'from-purple-950 via-fuchsia-900 to-slate-900';
      case 'navy':
      default: return 'from-slate-950 via-[#0f172a] to-cyan-950';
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
        console.error("Logout log error:", e);
      }
    }
    setUser(null);
    localStorage.removeItem('clinic_role');
    localStorage.removeItem('clinic_user');
    setAppView('login');
  };

  const isLight = theme === 'light';

  return (
    <div className="min-h-screen w-full flex bg-slate-950 transition-colors duration-700 font-sans overflow-hidden relative text-white">
      {/* Background gradients */}
      {!isLight && <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,#0c4a6e_0%,transparent_50%),radial-gradient(circle_at_70%_70%,#1e1b4b_0%,transparent_50%)] opacity-60 pointer-events-none" />}
      {isLight && <div className={`absolute inset-0 bg-gradient-to-br ${getThemeBackground()} opacity-100 pointer-events-none`} />}

      {appView !== 'dashboard' && <ThemeSwitcher theme={theme} setTheme={setTheme} />}

      {appView === 'dashboard' ? (
        <DashboardLayout 
          theme={theme} 
          setTheme={setTheme} 
          role={role} 
          user={user}
          onUserUpdate={(newUserData) => {
            setUser(newUserData);
            localStorage.setItem('clinic_user', JSON.stringify(newUserData));
          }}
          onLogout={handleLogout} 
        />
      ) : (
        <div className="w-full h-full min-h-screen flex flex-col lg:flex-row">
          <div className="w-full lg:w-7/12 flex items-center justify-center p-0">
            <LeftPanel theme={theme} />
          </div>

          {/* Right side - Forms */}
          <div className="w-full lg:w-5/12 flex items-center justify-center p-6 lg:p-8 relative z-10">
            <div className={`w-full max-w-sm p-10 rounded-3xl backdrop-blur-2xl border shadow-2xl transition-all duration-300 relative overflow-hidden
              ${isLight 
                ? 'bg-white/60 border-white/80 shadow-slate-200/50' 
                : 'bg-white/5 border-white/10 shadow-black/50'}`}
            >
              {/* Inner subtle glow for dark modes */}
              {!isLight && <div className="absolute -top-24 -right-24 w-48 h-48 bg-cyan-500/10 blur-[80px] rounded-full pointer-events-none" />}

              <div className="relative z-10 w-full">
                <AnimatePresence mode="wait">
                  {appView === 'login' ? (
                    <LoginForm 
                      key="login" 
                      theme={theme} 
                      portal={currentPortal}
                      onForgotPassword={() => setAppView('forgot-password')} 
                      onLogin={(selectedRole, loggedInUser) => {
                        setRole(selectedRole);
                        setUser(loggedInUser);
                        localStorage.setItem('clinic_role', selectedRole);
                        localStorage.setItem('clinic_user', JSON.stringify(loggedInUser));
                        setAppView('dashboard');
                      }} 
                      onSwitchPortal={(p) => navigateTo(p === 'admin' ? '/admin-login' : '/staff-login')}
                    />
                  ) : (
                    <ResetPasswordForm 
                      key="forgot-password" 
                      theme={theme} 
                      onBack={() => setAppView('login')} 
                    />
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
