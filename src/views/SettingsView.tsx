import React, { useState } from 'react';
import { clsx } from 'clsx';
import { Save, UserCircle, Upload, Shield, RotateCcw, Cloud, Download, CheckCircle2, AlertCircle } from 'lucide-react';
import type { Theme, Role } from '../types';

interface SettingsViewProps {
  theme: Theme;
  role: Role;
  user: any;
  onUserUpdate: (newUser: any) => void;
}

export function SettingsView({ theme, role, user, onUserUpdate }: SettingsViewProps) {
  const isLight = theme === 'light';
  
  // Profile forms state
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [age, setAge] = useState(user?.age || '');
  const [mobileNumber, setMobileNumber] = useState(user?.mobileNumber || '');
  const [email, setEmail] = useState(user?.email || '');
  const [profilePhoto, setProfilePhoto] = useState(user?.profilePhoto || '');
  
  const [profileSaved, setProfileSaved] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Password forms state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  
  const [passwordStatus, setPasswordStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    setProfileSaved(false);

    if (!fullName.trim()) {
      setProfileError("Full Name is required.");
      return;
    }

    try {
      const response = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: user?.id,
          fullName,
          age,
          mobileNumber,
          email,
          profilePhoto
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to update profile.");
      }

      onUserUpdate(data.user);
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 4000);
    } catch (err: any) {
      setProfileError(err.message || "An error occurred while saving profile.");
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordStatus(null);

    if (!currentPassword || !newPassword || !confirmNewPassword) {
      setPasswordStatus({ type: 'error', message: 'All password fields are required.' });
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setPasswordStatus({ type: 'error', message: 'New Password and Confirm Password do not match.' });
      return;
    }

    try {
      const response = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: user?.id,
          currentPassword,
          newPassword
        })
      });

      const data = await response.json();

      if (!response.ok) {
        // Must show exact requested string: "Current Password is Incorrect"
        setPasswordStatus({ type: 'error', message: data.error || 'Current Password is Incorrect' });
        return;
      }

      // Must show exact requested string: "Password Updated Successfully"
      setPasswordStatus({ type: 'success', message: 'Password Updated Successfully' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
    } catch (err: any) {
      setPasswordStatus({ type: 'error', message: err.message || 'Current Password is Incorrect' });
    }
  };

  const handlePhotoUploadMock = () => {
    const urls = [
      "https://images.unsplash.com/photo-1622253692010-333f2da6031d?q=80&w=300&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1537368910025-700350fe46c7?q=80&w=300&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1594824813573-246434de83fb?q=80&w=300&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?q=80&w=300&auto=format&fit=crop"
    ];
    const newPic = urls[Math.floor(Math.random() * urls.length)];
    setProfilePhoto(newPic);
  };

  const inputClass = clsx(
    "w-full rounded-xl px-4 py-3 text-sm focus:outline-none transition-colors border",
    isLight ? "bg-white/80 border-slate-200 text-slate-800 placeholder:text-slate-400 focus:border-cyan-500/50" 
            : "bg-slate-900/50 border-white/10 text-white placeholder:text-slate-600 focus:border-cyan-500/50"
  );
  
  const labelClass = clsx("block text-[10px] font-bold uppercase tracking-wider mb-2 ml-1", 
    isLight ? "text-slate-600" : "text-slate-400"
  );

  return (
    <div className="flex flex-col gap-6 lg:gap-8 h-full">
      <div className="flex justify-between items-center">
        <div>
          <h2 className={clsx("text-3xl font-display font-bold tracking-tight", isLight ? "text-slate-800" : "text-white")}>System Settings</h2>
          <p className={clsx("text-sm mt-1", isLight ? "text-slate-500" : "text-slate-400")}>Manage clinic preferences and security</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
        <div className="lg:col-span-2 flex flex-col gap-6">
          
          {/* Profile Settings Form */}
          <form onSubmit={handleSaveProfile} className={clsx("p-6 rounded-3xl border backdrop-blur-xl", 
            isLight ? "bg-white/60 border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
          )}>
            <div className="flex items-center gap-3 mb-6">
              <UserCircle className={clsx("w-6 h-6", isLight ? "text-cyan-600" : "text-cyan-400")} />
              <h3 className={clsx("text-lg font-bold font-display", isLight ? "text-slate-800" : "text-white")}>
                {role === 'admin' ? 'Admin Profile' : role === 'doctor' ? 'Doctor Profile' : 'Nurse Profile'}
              </h3>
            </div>
            
            <div className="flex flex-col md:flex-row gap-6 mb-6">
              <div className="flex flex-col items-center gap-3">
                <div className="w-24 h-24 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 p-[2px]">
                  <img 
                    src={profilePhoto || (role === 'nurse' ? "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?q=80&w=2070&auto=format&fit=crop" : role === 'doctor' ? "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?q=80&w=2070&auto=format&fit=crop" : "https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=1964&auto=format&fit=crop")} 
                    alt="Current Profile Photo" 
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover rounded-xl"
                  />
                </div>
                <button 
                  type="button" 
                  onClick={handlePhotoUploadMock}
                  className={clsx("text-xs font-bold px-3 py-1.5 rounded-lg border transition-colors flex items-center gap-1.5", 
                    isLight ? "bg-white border-slate-200 text-slate-600 hover:bg-slate-50" : "bg-black/20 border-white/10 text-slate-300 hover:bg-white/5"
                  )}
                >
                  <Upload className="w-3 h-3" /> Change Photo
                </button>
              </div>
              
              <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>{role === 'admin' ? 'Admin Name' : role === 'doctor' ? 'Doctor Name' : 'Nurse Name'}</label>
                  <input 
                    type="text" 
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className={inputClass} 
                    placeholder="Enter full name" 
                  />
                </div>
                <div>
                  <label className={labelClass}>Age</label>
                  <input 
                    type="number" 
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className={inputClass} 
                    placeholder="Enter age" 
                  />
                </div>
                <div>
                  <label className={labelClass}>Mobile Number</label>
                  <input 
                    type="tel" 
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    className={inputClass} 
                    placeholder="Enter mobile number" 
                  />
                </div>
                <div>
                  <label className={labelClass}>Email Address</label>
                  <input 
                    type="email" 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputClass} 
                    placeholder="Enter email id" 
                  />
                </div>
              </div>
            </div>
            
            <div className="flex justify-between pt-4 border-t border-white/5 items-center">
              <div>
                {profileError && (
                  <p className="text-red-500 text-xs font-semibold flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4" /> {profileError}
                  </p>
                )}
                {profileSaved && (
                  <div className="flex items-center gap-2 text-emerald-500 font-bold text-sm animate-in fade-in slide-in-from-right-4">
                    <CheckCircle2 className="w-4 h-4" /> Profile Updated Successfully
                  </div>
                )}
              </div>
              <button 
                type="submit"
                className={clsx("px-6 py-2.5 rounded-xl text-sm font-bold shadow-lg flex items-center gap-2 transition-all duration-300 active:scale-95", 
                isLight ? "bg-cyan-500 text-white hover:bg-cyan-400 shadow-cyan-200/50" : "bg-cyan-500 text-slate-950 hover:bg-cyan-400 shadow-cyan-500/20"
              )}>
                <Save className="w-4 h-4" /> Save Profile
              </button>
            </div>
          </form>

          {/* Security & Password Changing Form */}
          <form onSubmit={handleChangePassword} className={clsx("p-6 rounded-3xl border backdrop-blur-xl", 
            isLight ? "bg-white/60 border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
          )}>
            <div className="flex items-center gap-3 mb-6">
              <Shield className={clsx("w-6 h-6", isLight ? "text-cyan-600" : "text-cyan-400")} />
              <h3 className={clsx("text-lg font-bold font-display", isLight ? "text-slate-800" : "text-white")}>Security & Password</h3>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div className="md:col-span-2">
                <label className={labelClass}>Current Password</label>
                <input 
                  type="password" 
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••" 
                  className={inputClass} 
                />
              </div>
              <div>
                <label className={labelClass}>New Password</label>
                <input 
                  type="password" 
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••" 
                  className={inputClass} 
                />
              </div>
              <div>
                <label className={labelClass}>Confirm New Password</label>
                <input 
                  type="password" 
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="••••••••" 
                  className={inputClass} 
                />
              </div>
            </div>
            
            <div className="flex justify-between pt-4 border-t border-white/5 items-center">
              <div>
                {passwordStatus && (
                  <div className={clsx("font-bold text-xs flex items-center gap-1.5", 
                    passwordStatus.type === 'error' ? "text-red-500" : "text-emerald-500"
                  )}>
                    {passwordStatus.type === 'error' ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                    {passwordStatus.message}
                  </div>
                )}
              </div>
              <button 
                type="submit"
                className={clsx("px-6 py-2.5 rounded-xl text-sm font-bold border transition-all duration-300", 
                  isLight ? "border-slate-300 bg-white hover:bg-slate-50 text-slate-700" : "border-white/10 bg-white/5 hover:bg-white/10 text-white"
                )}
              >
                Update Password
              </button>
            </div>
          </form>
        </div>

        {/* System & Data Backup Sidebar */}
        <div className="flex flex-col gap-6">
          <div className={clsx("p-6 rounded-3xl border backdrop-blur-xl", 
            isLight ? "bg-white/60 border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
          )}>
            <div className="flex items-center gap-3 mb-6">
              <Cloud className={clsx("w-6 h-6", isLight ? "text-emerald-600" : "text-emerald-400")} />
              <h3 className={clsx("text-lg font-bold font-display", isLight ? "text-slate-800" : "text-white")}>Data & Backup</h3>
            </div>
            
            <div className="space-y-4">
              <div className={clsx("p-4 rounded-2xl border", isLight ? "bg-emerald-50 border-emerald-100" : "bg-emerald-500/10 border-emerald-500/20")}>
                <div className="flex justify-between items-center mb-2">
                  <span className={clsx("text-sm font-bold", isLight ? "text-emerald-800" : "text-emerald-400")}>Auto-Backup Active</span>
                  <span className={clsx("text-xs", isLight ? "text-emerald-600" : "text-emerald-500")}>Daily at 2:00 AM</span>
                </div>
                <p className={clsx("text-xs", isLight ? "text-emerald-700/70" : "text-emerald-400/70")}>Last backup completed successfully today.</p>
              </div>
              
              <button type="button" className={clsx("w-full py-3 rounded-xl text-sm font-bold border flex items-center justify-center gap-2 transition-colors", 
                isLight ? "border-slate-200 text-slate-700 hover:bg-slate-50" : "border-white/10 text-white hover:bg-white/5"
              )}>
                <Download className="w-4 h-4" /> Download Manual Backup
              </button>
              
              <button type="button" className={clsx("w-full py-3 rounded-xl text-sm font-bold border flex items-center justify-center gap-2 transition-colors", 
                isLight ? "border-rose-200 text-rose-600 hover:bg-rose-50" : "border-rose-500/20 text-rose-400 hover:bg-rose-500/10"
              )}>
                <RotateCcw className="w-4 h-4" /> Restore from Backup
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
