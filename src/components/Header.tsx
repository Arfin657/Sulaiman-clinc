import React, { useState, useEffect, useRef } from 'react';
import { format } from 'date-fns';
import { Bell, Palette, Menu, Settings, X, Camera, Upload, CheckCircle2, User, Loader, AlertCircle, Save } from 'lucide-react';
import { ThemeSwitcher } from './ThemeSwitcher';
import { useTheme } from '../context/ThemeContext';
import type { Theme, Role } from '../types';
import { getThemeClasses } from '../utils/theme';

interface HeaderProps {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  role?: Role | 'Admin';
  user?: any;
  toggleSidebar?: () => void;
  isLogin?: boolean;
  onUserUpdate?: (updatedUser: any) => void;
  onLogout?: () => void;
}

export function Header({ theme, setTheme, role, user, toggleSidebar, isLogin, onUserUpdate, onLogout }: HeaderProps) {
  const { logoUrl } = useTheme();
  const [time, setTime] = useState(new Date());
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [recentBills, setRecentBills] = useState<any[]>([]);
  
  const themeStyles = getThemeClasses(theme);

  const notificationRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setShowProfileDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Profile modal state
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhoto, setEditPhoto] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (showProfileModal) {
      setEditName(user?.fullName || (role === 'nurse' || role === 'Nurse' ? 'Nurse One' : role === 'doctor' || role === 'Doctor' ? 'Dr. Sulaiman' : 'System Administrator'));
      setEditPhoto(getProfilePhoto());
      setSaveSuccess(false);
      setSaveError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showProfileModal, user, role]);

  const avatarPresets = [
    { url: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=150&h=150&fit=crop&crop=faces&auto=format&q=80", label: "Admin Standard" },
    { url: "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=150&h=150&fit=crop&crop=faces&auto=format&q=80", label: "Doctor Primary" },
    { url: "https://images.unsplash.com/photo-1537368910025-700350fe46c7?w=150&h=150&fit=crop&crop=faces&auto=format&q=80", label: "Doctor Male" },
    { url: "https://images.unsplash.com/photo-1594824813573-246434de83fb?w=150&h=150&fit=crop&crop=faces&auto=format&q=80", label: "Doctor Female" },
    { url: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=150&h=150&fit=crop&crop=faces&auto=format&q=80", label: "Nurse Primary" },
    { url: "https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=150&h=150&fit=crop&crop=faces&auto=format&q=80", label: "Nurse Alternative" }
  ];

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      alert("Unsupported format. Please upload JPG, PNG, JPEG, or WEBP.");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setEditPhoto(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveError(null);
    setSaveSuccess(false);

    if (!editName.trim()) {
      setSaveError("Full Name is required.");
      setIsSaving(false);
      return;
    }

    try {
      if (user?.id) {
        const response = await fetch('/api/auth/profile', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: user.id,
            fullName: editName,
            age: user.age,
            mobileNumber: user.mobileNumber,
            email: user.email,
            profilePhoto: editPhoto
          })
        });

        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || "Failed to update profile in database.");
        }

        if (onUserUpdate) {
          onUserUpdate(data.user);
        }
      } else {
        const mockUpdatedUser = {
          ...user,
          fullName: editName,
          profilePhoto: editPhoto
        };
        if (onUserUpdate) {
          onUserUpdate(mockUpdatedUser);
        }
      }

      setSaveSuccess(true);
      setTimeout(() => {
        setShowProfileModal(false);
      }, 1500);
    } catch (err: any) {
      setSaveError(err.message || "An error occurred while saving profile.");
    } finally {
      setIsSaving(false);
    }
  };

  const [lowStockMeds, setLowStockMeds] = useState<any[]>([]);
  const [dbNotifications, setDbNotifications] = useState<any[]>([]);
  const [hasUnread, setHasUnread] = useState(() => {
    return localStorage.getItem('clinic_has_unread_notifications') !== 'false';
  });

  useEffect(() => {
    if (showNotifications) {
      setHasUnread(false);
      localStorage.setItem('clinic_has_unread_notifications', 'false');
    }
  }, [showNotifications]);

  const prevNotificationsLength = useRef(0);
  useEffect(() => {
    if (dbNotifications.length > prevNotificationsLength.current) {
      setHasUnread(true);
      localStorage.setItem('clinic_has_unread_notifications', 'true');
    }
    prevNotificationsLength.current = dbNotifications.length;
  }, [dbNotifications]);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!isLogin) {
      fetch('/api/billing')
        .then(res => res.json())
        .then(data => {
           if (Array.isArray(data)) {
             setRecentBills(data.slice(0, 3));
           }
        })
        .catch(() => {});

      fetch('/api/notifications')
        .then(res => res.json())
        .then(data => {
           if (Array.isArray(data)) {
             setDbNotifications(data.slice(0, 10));
           }
        })
        .catch(() => {});

      if (role !== 'doctor' && role !== 'Doctor') {
        fetch('/api/medicines')
          .then(res => res.json())
          .then(data => {
            if (Array.isArray(data)) {
              const lowMeds = data.filter((m: any) => {
                const stock = m.stock_quantity !== undefined ? m.stock_quantity : m.stockQuantity;
                return stock < 10;
              });
              setLowStockMeds(lowMeds);
            }
          })
          .catch(() => {});
      } else {
        setLowStockMeds([]);
      }
    }
  }, [isLogin, showNotifications, role]);

  const isLight = theme === 'white';

  const getGreetingText = () => {
    const hour = time.getHours();
    let greeting = '';
    if (hour >= 5 && hour < 12) greeting = 'Good Morning';
    else if (hour >= 12 && hour < 17) greeting = 'Good Afternoon';
    else if (hour >= 17 && hour < 21) greeting = 'Good Evening';
    else greeting = 'Good Night';

    let name = '';
    if (isLogin) {
      if (role === 'Admin') name = 'Admin';
      else name = 'Guest';
    } else if (user?.fullName) {
      if (role === 'doctor' || role === 'Doctor') {
        const hasDr = user.fullName.toLowerCase().startsWith('dr');
        name = `${hasDr ? '' : 'Dr. '}${user.fullName}`;
      } else if (role === 'nurse' || role === 'Nurse') {
        const hasNurse = user.fullName.toLowerCase().startsWith('nurse');
        name = `${hasNurse ? '' : 'Nurse '}${user.fullName}`;
      } else {
        name = user.fullName;
      }
    } else {
      if (role === 'doctor' || role === 'Doctor') name = 'Dr. Sulaiman';
      else if (role === 'nurse' || role === 'Nurse') name = 'Nurse One';
      else name = 'Admin';
    }
    
    return `${greeting}, ${name}`;
  };

  const getProfilePhoto = () => {
    if (isLogin) {
      return "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=150&h=150&fit=crop&crop=faces&auto=format&q=80";
    }
    if (user?.profilePhoto) {
      return user.profilePhoto;
    }
    return (role === 'nurse' || role === 'Nurse')
      ? "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=150&h=150&fit=crop&crop=faces&auto=format&q=80" 
      : (role === 'doctor' || role === 'Doctor')
        ? "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=150&h=150&fit=crop&crop=faces&auto=format&q=80" 
        : "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&h=150&fit=crop&crop=faces&auto=format&q=80";
  };

  const getUserDisplayName = () => {
    if (isLogin) {
      if (role === 'Admin') return 'Admin';
      return 'Guest';
    }
    if (user?.fullName) {
      if (role === 'doctor' || role === 'Doctor') {
        const hasDr = user.fullName.toLowerCase().startsWith('dr');
        return `${hasDr ? '' : 'Dr. '}${user.fullName}`;
      } else if (role === 'nurse' || role === 'Nurse') {
        const hasNurse = user.fullName.toLowerCase().startsWith('nurse');
        return `${hasNurse ? '' : 'Nurse '}${user.fullName}`;
      }
      return user.fullName;
    }
    if (role === 'doctor' || role === 'Doctor') return 'Dr. Sulaiman';
    if (role === 'nurse' || role === 'Nurse') return 'Nurse One';
    return 'Admin';
  };

  return (
    <header className={`h-16 md:h-20 flex items-center justify-between px-4 md:px-8 border-b backdrop-blur-md relative z-10 ${themeStyles.headerBg} ${themeStyles.headerText}`}>
      {isLogin ? (
        <>
          <div className="flex items-center gap-3 md:gap-4">
             <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl flex items-center justify-center border shadow-lg bg-white/20 backdrop-blur-md border-white/30 text-white shadow-[0_0_15px_rgba(255,255,255,0.2)] p-1">
                <img 
                  src={logoUrl} 
                  alt="Sulaiman Clinic Logo" 
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain" 
                  onError={(e) => { e.currentTarget.src = "/api/logo/image"; }}
                />
             </div>
             <div className="flex flex-col">
               <h1 className={`text-xs sm:text-sm md:text-lg font-bold tracking-widest uppercase drop-shadow-md`}>Sulaiman Clinic</h1>
               <p className={`text-[9px] sm:text-[10px] md:text-xs uppercase tracking-[0.2em] font-medium opacity-80`}>Management System</p>
             </div>
          </div>
          <div className="flex items-center">
             <ThemeSwitcher theme={theme} setTheme={setTheme} user={user} isLight={isLight} />
          </div>
        </>
      ) : (
        <>
          <div className="flex items-center gap-3">
            {toggleSidebar && (
              <button 
                onClick={toggleSidebar}
                className={`md:hidden p-2 rounded-lg transition-colors hover:bg-black/10`}
              >
                <Menu className="w-5 h-5" />
              </button>
            )}
            
            {/* Small Header Logo 35x35px */}
            <div className="w-[35px] h-[35px] rounded-lg overflow-hidden shrink-0 bg-white/15 p-0.5 shadow-sm border border-white/10 flex items-center justify-center">
              <img 
                src={logoUrl} 
                alt="Sulaiman Clinic Logo" 
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain" 
                onError={(e) => { e.currentTarget.src = "/api/logo/image"; }}
              />
            </div>
            
            <div className="flex flex-col ml-0.5">
              <h2 
                className={`text-xs sm:text-sm md:text-base font-bold uppercase tracking-wider ${themeStyles.primaryText}`}
              >
                {getGreetingText()}
              </h2>
              <p className={`hidden sm:block text-xs opacity-70 mt-0.5 font-mono`}>
                {format(time, 'EEEE, dd MMM yyyy • hh:mm:ss a')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 md:gap-4">
            <ThemeSwitcher theme={theme} setTheme={setTheme} user={user} isLight={isLight} />
            
            <div className="flex items-center gap-2 md:gap-3">
              <div className="h-8 w-px bg-current opacity-10 mx-1 hidden sm:block"></div>
              
              <div className="relative" ref={notificationRef}>
                <button 
                  onClick={() => {
                    setShowNotifications(!showNotifications);
                    setShowProfileDropdown(false);
                  }}
                  className={`relative p-2 rounded-full transition-colors hover:bg-black/10 bg-black/5 border border-black/10 dark:hover:bg-white/10 dark:bg-white/5 dark:border-white/10`}
                >
                  <Bell className="w-4 h-4 md:w-5 md:h-5" />
                  {hasUnread && (
                    <span className="absolute top-1 right-1 w-2 md:w-2.5 h-2 md:h-2.5 rounded-full bg-red-500 border-2 border-inherit"></span>
                  )}
                </button>
                {showNotifications && (
                  <div className={`absolute top-full right-0 mt-3 w-72 md:w-80 p-4 rounded-2xl shadow-2xl backdrop-blur-xl border border-slate-200/20 z-50 animate-in fade-in slide-in-from-top-2 ${isLight ? 'bg-white text-black' : 'bg-white text-slate-800'}`}>
                     <div className="flex justify-between items-center mb-4 border-b pb-3">
                       <h3 className="font-bold uppercase tracking-wider text-sm opacity-80">Notifications</h3>
                       <button onClick={() => setShowNotifications(false)} className={`opacity-50 hover:opacity-100 ${isLight ? "text-black" : ""}`}>
                         <Menu className="w-4 h-4 hidden" /> {/* spacer or icon if needed */}
                         <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                       </button>
                     </div>
                     <div className="flex flex-col gap-3 max-h-64 overflow-y-auto custom-scrollbar">
                        <div className={`p-3 rounded-xl flex items-start gap-3 bg-slate-50`}>
                           <div className={`w-8 h-8 rounded-full bg-cyan-500/20 ${isLight ? 'text-black' : 'text-cyan-500'} flex items-center justify-center shrink-0`}>
                              <Bell className="w-4 h-4" />
                           </div>
                           <div className="flex flex-col">
                             <span className="text-sm font-bold">{getGreetingText()}</span>
                             <span className="text-xs opacity-60 mt-0.5">Welcome back to the portal</span>
                           </div>
                        </div>
                        {/* Filtered Database Notifications */}
                        {(() => {
                          const userRole = role?.toLowerCase();
                          return dbNotifications.filter(notif => {
                            const type = notif.type;
                            if (userRole === 'admin') {
                              return true;
                            } else if (userRole === 'doctor') {
                              return ['bill_generated', 'stock_updated', 'low_stock', 'attendance', 'login_activity'].includes(type);
                            } else if (userRole === 'nurse') {
                              return ['attendance', 'bill_generated'].includes(type);
                            }
                            return true;
                          }).map(notif => (
                            <div key={`db-${notif.id}`} className="p-3 rounded-xl flex items-start gap-3 bg-slate-50 text-black border border-slate-100">
                               <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 font-bold text-sm ${notif.type === 'low_stock' ? `bg-rose-500/10 ${isLight ? 'text-black' : 'text-rose-500'}` : notif.type === 'bill_generated' ? `bg-emerald-500/10 ${isLight ? 'text-black' : 'text-emerald-500'}` : `bg-cyan-500/10 ${isLight ? 'text-black' : 'text-cyan-500'}`}`}>
                                  {notif.type === 'low_stock' ? '⚠' : notif.type === 'bill_generated' ? '₹' : 'ℹ'}
                               </div>
                               <div className="flex flex-col text-left">
                                 <span className="text-xs font-bold uppercase tracking-wider text-black">{notif.title}</span>
                                 <span className="text-xs text-black mt-0.5">{notif.message}</span>
                               </div>
                            </div>
                          ));
                        })()}

                        {dbNotifications.length === 0 && (
                          <>
                            {role?.toLowerCase() !== 'nurse' && lowStockMeds.map((med) => {
                              const stock = med.stock_quantity !== undefined ? med.stock_quantity : med.stockQuantity;
                              return (
                                <div key={`low-${med.id}`} className="p-3 rounded-xl flex items-start gap-3 bg-rose-50 border border-rose-100 text-rose-900">
                                   <div className={`w-8 h-8 rounded-full bg-rose-500/10 ${isLight ? 'text-black' : 'text-rose-500'} flex items-center justify-center shrink-0 font-bold text-base`}>
                                      ⚠
                                   </div>
                                   <div className="flex flex-col text-left">
                                     <span className="text-xs font-bold uppercase tracking-wider text-rose-600">Low Stock Alert</span>
                                     <span className="text-xs font-bold text-black">{med.name} - Only {stock} Left</span>
                                   </div>
                                </div>
                              );
                            })}
                            {recentBills.map(bill => (
                              <div key={bill.id} className={`p-3 rounded-xl flex items-start gap-3 bg-slate-50`}>
                                 <div className={`w-8 h-8 rounded-full bg-emerald-500/20 ${isLight ? 'text-black' : 'text-emerald-500'} flex items-center justify-center shrink-0`}>
                                    <span className="font-bold text-xs">₹</span>
                                 </div>
                                 <div className="flex flex-col">
                                   <span className="text-sm font-bold">Bill Generated Successfully</span>
                                   <span className="text-xs opacity-60 mt-0.5">Invoice No: {bill.billNumber}</span>
                                 </div>
                              </div>
                            ))}
                          </>
                        )}
                     </div>
                  </div>
                )}
              </div>

              <div className="relative" ref={profileRef}>
                <button 
                  onClick={() => {
                    setShowProfileDropdown(!showProfileDropdown);
                    setShowNotifications(false);
                  }}
                  className="w-8 h-8 md:w-10 md:h-10 rounded-full p-[2px] shadow-lg bg-black/10 dark:bg-white/20 cursor-pointer hover:scale-105 hover:opacity-90 active:scale-95 transition-all flex items-center justify-center"
                  title="Click to view profile menu"
                >
                  <img 
                    src={getProfilePhoto()} 
                    alt="Profile" 
                    className="w-full h-full object-cover rounded-full border-2 border-transparent"
                    onError={(e) => { e.currentTarget.src = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=1964&auto=format&fit=crop"; }}
                  />
                </button>
                
                {showProfileDropdown && (
                  <div className={`absolute top-full right-0 mt-3 w-72 md:w-80 p-4 rounded-2xl shadow-2xl backdrop-blur-xl border border-slate-200/20 z-50 animate-in fade-in slide-in-from-top-2 ${isLight ? 'bg-white text-black' : 'bg-white text-slate-800'} dark:bg-slate-900 dark:text-white`}>
                     <div className="flex flex-col items-center justify-center py-4 border-b border-black/5 dark:border-white/5 text-center">
                        <div className={`w-16 h-16 rounded-full p-0.5 shadow-md mb-3 shrink-0 ${theme === 'black' ? 'bg-white/20' : 'bg-gradient-to-tr from-cyan-500 via-blue-500 to-indigo-600'}`}>
                          <img 
                            src={getProfilePhoto()} 
                            alt={getUserDisplayName()} 
                            className="w-full h-full object-cover rounded-full border-2 border-white dark:border-slate-900"
                            onError={(e) => { e.currentTarget.src = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=1964&auto=format&fit=crop"; }}
                          />
                        </div>
                        <span className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1">{getUserDisplayName()}</span>
                        <span className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 uppercase tracking-wider mt-0.5">
                          {role === 'Admin' || role === 'admin' ? 'Admin' : role === 'doctor' || role === 'Doctor' ? 'Doctor' : 'Nurse'}
                        </span>
                     </div>
                     <div className="mt-3 flex flex-col gap-1">
                        <button 
                          onClick={() => {
                            setShowProfileDropdown(false);
                            if (onLogout) {
                              onLogout();
                            } else {
                              window.location.reload();
                            }
                          }}
                          className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-bold text-red-500 hover:bg-red-500/10 transition-colors flex items-center gap-2"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                          </svg>
                          Logout
                        </button>
                     </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Modern Profile Display Modal (Shows ONLY Profile Photo and User Name per request) */}
      {showProfileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div 
            className={`w-full max-w-xs rounded-3xl border shadow-2xl p-6 relative overflow-hidden text-center transition-all transform animate-in zoom-in-95 duration-200 ${
              isLight ? "bg-white border-slate-200 text-black" : "bg-slate-900 border-white/10 text-white"
            }`}
          >
            {/* Close Button */}
            <button 
              onClick={() => setShowProfileModal(false)}
              className="absolute top-4 right-4 p-1 rounded-full hover:bg-current/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Profile Photo (Glowing Ring, centered) */}
            <div className="mt-4 mb-5 flex justify-center">
              <div className={`w-28 h-28 rounded-full p-[3px] shadow-lg ${theme === 'black' ? 'bg-white/20' : 'bg-gradient-to-tr from-cyan-500 via-blue-500 to-indigo-600 shadow-cyan-500/10'}`}>
                <img 
                  src={getProfilePhoto()} 
                  alt={getUserDisplayName()} 
                  className="w-full h-full object-cover rounded-full border-2 border-inherit"
                  onError={(e) => { e.currentTarget.src = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=1964&auto=format&fit=crop"; }}
                />
              </div>
            </div>

            {/* User Name */}
            <h3 className={`text-xl font-bold tracking-tight font-display mb-1 ${isLight ? "text-slate-900" : "text-white"}`}>
              {getUserDisplayName()}
            </h3>
            
            {/* Minimal subtitle role */}
            <p className="text-[10px] uppercase tracking-[0.15em] opacity-50 font-bold mb-3">
              {role === 'Admin' || role === 'admin' ? 'System Administrator' : role === 'doctor' || role === 'Doctor' ? 'Medical Practitioner' : 'Nursing Officer'}
            </p>
          </div>
        </div>
      )}
    </header>
  );
}

