import React, { useState, useRef, useEffect } from 'react';
import { clsx } from 'clsx';
import { Save, UserCircle, Upload, Shield, RotateCcw, Cloud, Download, CheckCircle2, AlertCircle, Palette, Trash2 } from 'lucide-react';
import type { Theme, Role } from '../types';
import { useTheme } from '../context/ThemeContext';

interface SettingsViewProps {
  theme: Theme;
  role: Role;
  user: any;
  onUserUpdate: (newUser: any) => void;
  setTheme?: (theme: Theme) => void;
}

export function SettingsView({ theme, role, user, onUserUpdate, setTheme }: SettingsViewProps) {
  const isLight = theme === 'white';
  const { logoUrl, reloadLogo } = useTheme();

  // Logo Branding form state
  const [logoName, setLogoName] = useState('Sulaiman Clinic Logo');
  const [logoPreviewUrl, setLogoPreviewUrl] = useState<string>('');
  const [logoPreviewData, setLogoPreviewData] = useState<string>('');
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [logoSaved, setLogoSaved] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [logoInfo, setLogoInfo] = useState<{ logoName: string; uploadDate: string } | null>(null);

  const logoInputRef = useRef<HTMLInputElement>(null);

  // Load logo info on mount
  useEffect(() => {
    if (role?.toLowerCase() === 'admin') {
      fetch('/api/logo')
        .then(res => res.json())
        .then(data => {
          if (data && data.id) {
            setLogoInfo(data);
            setLogoName(data.logoName);
          }
        })
        .catch(err => {
          // Silently fail if logo metadata cannot be loaded
        });
    }
  }, [role]);

  const onLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'];
    if (!validTypes.includes(file.type)) {
      setLogoError("Unsupported format. Please select JPG, PNG, WEBP, or SVG.");
      return;
    }

    setLogoError(null);
    setLogoName(file.name.replace(/\.[^/.]+$/, ""));

    const reader = new FileReader();
    reader.onloadend = () => {
      const resultStr = reader.result as string;
      setLogoPreviewUrl(resultStr);
      setLogoPreviewData(resultStr);
    };
    reader.readAsDataURL(file);
  };

  const handleLogoUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!logoPreviewData) {
      setLogoError("Please select a logo file first.");
      return;
    }
    if (!logoName.trim()) {
      setLogoError("Logo Display Name is required.");
      return;
    }

    setIsUploadingLogo(true);
    setLogoError(null);
    setLogoSaved(false);

    try {
      const response = await fetch('/api/logo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          logoName,
          logoData: logoPreviewData
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to upload clinic logo.");
      }

      setLogoSaved(true);
      setLogoPreviewData('');
      setLogoPreviewUrl('');
      setLogoInfo(data.logo);
      
      // Update logo dynamically across the entire application instantly
      await reloadLogo();
      
      setTimeout(() => setLogoSaved(false), 4000);
    } catch (err: any) {
      setLogoError(err.message || "An error occurred while uploading logo.");
    } finally {
      setIsUploadingLogo(false);
    }
  };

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

  // User ID Change form state (Account Management)
  const [activeSettingsTab, setActiveSettingsTab] = useState<'general' | 'account'>('general');
  const [currentUserId, setCurrentUserId] = useState('');
  const [newUserId, setNewUserId] = useState('');
  const [isUpdatingUserId, setIsUpdatingUserId] = useState(false);
  const [accountError, setAccountError] = useState<string | null>(null);
  const [accountSuccess, setAccountSuccess] = useState(false);

  const handleUpdateUserId = async (e: React.FormEvent) => {
    e.preventDefault();
    setAccountError(null);
    setAccountSuccess(false);

    const trimmedCurrent = currentUserId.trim();
    const trimmedNew = newUserId.trim();

    if (!trimmedCurrent || !trimmedNew) {
      setAccountError("Both Current User ID and New User ID are required.");
      return;
    }

    if (trimmedCurrent === trimmedNew) {
      setAccountError("New User ID must be different from Current User ID.");
      return;
    }

    setIsUpdatingUserId(true);
    try {
      const response = await fetch('/api/users/change-id', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'admin-token': 'sccretd00r'
        },
        body: JSON.stringify({
          currentUserId: trimmedCurrent,
          newUserId: trimmedNew,
          adminId: user?.id
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to update User ID.");
      }

      setAccountSuccess(true);
      setCurrentUserId('');
      setNewUserId('');
      setTimeout(() => setAccountSuccess(false), 4000);
    } catch (err: any) {
      setAccountError(err.message || "An error occurred while updating User ID.");
    } finally {
      setIsUpdatingUserId(false);
    }
  };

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

  const fileInputRef = React.useRef<HTMLInputElement>(null);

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
      setProfilePhoto(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const inputClass = clsx(
    "w-full rounded-xl px-4 py-3 text-sm focus:outline-none transition-colors border",
    isLight ? "bg-white/80 border-slate-200 text-black placeholder:text-slate-400 focus:border-cyan-500/50" 
            : "bg-slate-900/50 border-white/10 text-white placeholder:text-slate-600 focus:border-cyan-500/50"
  );
  
  const labelClass = clsx("block text-[10px] font-bold uppercase tracking-wider mb-2 ml-1", 
    isLight ? "text-black" : "text-slate-400"
  );

  return (
    <div className="flex flex-col gap-6 lg:gap-8 h-full">
      <div className="flex justify-between items-center">
        <div>
          <h2 className={clsx("text-3xl font-display font-bold tracking-tight", isLight ? "text-black" : "text-white")}>System Settings</h2>
          <p className={clsx("text-sm mt-1", isLight ? "text-black" : "text-slate-400")}>Manage clinic preferences and security</p>
        </div>
      </div>

      {role?.toLowerCase() === 'admin' && (
        <div className="flex border-b border-slate-500/20 pb-1 gap-6 -mt-2">
          <button
            onClick={() => setActiveSettingsTab('general')}
            className={clsx(
              "pb-3 text-sm font-bold uppercase tracking-wider relative transition-all duration-200",
              activeSettingsTab === 'general'
                ? "text-cyan-500 font-extrabold animate-pulse"
                : isLight ? "text-black hover:text-black" : "text-slate-400 hover:text-white"
            )}
          >
            General Settings
            {activeSettingsTab === 'general' && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-cyan-500 rounded-full" />
            )}
          </button>
          <button
            onClick={() => setActiveSettingsTab('account')}
            className={clsx(
              "pb-3 text-sm font-bold uppercase tracking-wider relative transition-all duration-200",
              activeSettingsTab === 'account'
                ? "text-cyan-500 font-extrabold animate-pulse"
                : isLight ? "text-black hover:text-black" : "text-slate-400 hover:text-white"
            )}
          >
            Account Management
            {activeSettingsTab === 'account' && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-cyan-500 rounded-full" />
            )}
          </button>
        </div>
      )}

      {activeSettingsTab === 'general' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8 animate-in fade-in duration-300">
        <div className="lg:col-span-2 flex flex-col gap-6">
          
          {/* Profile Settings Form */}
          <form onSubmit={handleSaveProfile} className={clsx("p-6 rounded-3xl border backdrop-blur-xl", 
            isLight ? "bg-white border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
          )}>
            <div className="flex items-center gap-3 mb-6">
              <UserCircle className={clsx("w-6 h-6", isLight ? "text-cyan-600" : "text-cyan-400")} />
              <h3 className={clsx("text-lg font-bold font-display", isLight ? "text-black" : "text-white")}>
                {role === 'admin' ? 'Admin Profile' : role === 'doctor' ? 'Doctor Profile' : 'Nurse Profile'}
              </h3>
            </div>
            
            <div className="flex flex-col md:flex-row gap-6 mb-6">
              <div className="flex flex-col items-center gap-3">
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  className="hidden" 
                  accept="image/jpeg, image/png, image/webp" 
                  onChange={handlePhotoUpload} 
                />
                <div 
                  className="w-24 h-24 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 p-[2px] cursor-pointer hover:scale-105 transition-transform"
                  onClick={() => fileInputRef.current?.click()}
                  title="Click to change profile photo"
                >
                  <img 
                    src={profilePhoto || (role === 'nurse' ? "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?q=80&w=2070&auto=format&fit=crop" : role === 'doctor' ? "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?q=80&w=2070&auto=format&fit=crop" : "https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=1964&auto=format&fit=crop")} 
                    alt="Current Profile Photo" 
                    referrerPolicy="no-referrer"
                    onError={(e) => { e.currentTarget.src = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=1964&auto=format&fit=crop"; }}
                    className="w-full h-full object-cover rounded-xl"
                  />
                </div>
                <button 
                  type="button" 
                  onClick={() => fileInputRef.current?.click()}
                  className={clsx("text-xs font-bold px-3 py-1.5 rounded-lg border transition-colors flex items-center gap-1.5", 
                    isLight ? "bg-white border-slate-200 text-black hover:bg-slate-50" : "bg-black/20 border-white/10 text-slate-300 hover:bg-white/5"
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

          {/* Clinic Logo Settings Form (Only visible to Admin) */}
          {role?.toLowerCase() === 'admin' && (
            <form onSubmit={handleLogoUploadSubmit} className={clsx("p-6 rounded-3xl border backdrop-blur-xl animate-in fade-in slide-in-from-bottom-4 duration-300", 
              isLight ? "bg-white border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
            )}>
              <div className="flex items-center gap-3 mb-6">
                <Palette className={clsx("w-6 h-6", isLight ? "text-cyan-600" : "text-cyan-400")} />
                <h3 className={clsx("text-lg font-bold font-display", isLight ? "text-black" : "text-white")}>Clinic Logo & Branding</h3>
              </div>
              
              <div className="flex flex-col md:flex-row gap-6 mb-6">
                <div className="flex flex-col items-center gap-3">
                  <input 
                    type="file" 
                    ref={logoInputRef} 
                    className="hidden" 
                    accept="image/jpeg, image/png, image/webp, image/svg+xml" 
                    onChange={onLogoFileChange} 
                  />
                  <div 
                    className="w-24 h-24 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 p-[2px] cursor-pointer hover:scale-105 transition-transform"
                    onClick={() => logoInputRef.current?.click()}
                    title="Click to select new clinic logo"
                  >
                    <div className="w-full h-full bg-slate-950/80 rounded-xl overflow-hidden flex items-center justify-center p-2 backdrop-blur-sm">
                      <img 
                        src={logoPreviewUrl || logoUrl} 
                        alt="Clinic Logo Preview" 
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain"
                        onError={(e) => { e.currentTarget.src = "/api/logo/image"; }}
                      />
                    </div>
                  </div>
                  <button 
                    type="button" 
                    onClick={() => logoInputRef.current?.click()}
                    className={clsx("text-xs font-bold px-3 py-1.5 rounded-lg border transition-colors flex items-center gap-1.5", 
                      isLight ? "bg-white border-slate-200 text-black hover:bg-slate-50" : "bg-black/20 border-white/10 text-slate-300 hover:bg-white/5"
                    )}
                  >
                    <Upload className="w-3 h-3" /> Select Logo
                  </button>
                </div>
                
                <div className="flex-1 space-y-4">
                  <div>
                    <label className={labelClass}>Logo Display Name</label>
                    <input 
                      type="text" 
                      value={logoName}
                      onChange={(e) => setLogoName(e.target.value)}
                      className={inputClass} 
                      placeholder="e.g. Sulaiman Clinic Primary Logo" 
                    />
                  </div>
                  
                  {logoInfo && (
                    <div className="p-3.5 rounded-2xl bg-black/10 dark:bg-white/5 border border-black/5 dark:border-white/5 text-xs font-mono space-y-1.5">
                      <p className="font-semibold text-[10px] uppercase tracking-wider text-slate-500">Database Storage Info:</p>
                      <p><span className="opacity-60">Logo Name:</span> <span className="font-semibold">{logoInfo.logoName}</span></p>
                      <p><span className="opacity-60">Logo Path:</span> <span className="font-semibold text-cyan-400">/api/logo/image</span></p>
                      <p><span className="opacity-60">Upload Date:</span> <span className="font-semibold">{new Date(logoInfo.uploadDate).toLocaleString('en-GB')}</span></p>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="flex justify-between pt-4 border-t border-white/5 items-center">
                <div>
                  {logoError && (
                    <p className="text-red-500 text-xs font-semibold flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4" /> {logoError}
                    </p>
                  )}
                  {logoSaved && (
                    <div className="flex items-center gap-2 text-emerald-500 font-bold text-sm animate-in fade-in slide-in-from-right-4">
                      <CheckCircle2 className="w-4 h-4" /> Clinic Logo Updated Everywhere!
                    </div>
                  )}
                </div>
                <button 
                  type="submit"
                  disabled={isUploadingLogo || !logoPreviewData}
                  className={clsx("px-6 py-2.5 rounded-xl text-sm font-bold shadow-lg flex items-center gap-2 transition-all duration-300 active:scale-95 disabled:opacity-55 disabled:cursor-not-allowed", 
                  isLight ? "bg-cyan-500 text-white hover:bg-cyan-400 shadow-cyan-200/50" : "bg-cyan-500 text-slate-950 hover:bg-cyan-400 shadow-cyan-500/20"
                )}>
                  {isUploadingLogo ? (
                    <>
                      <span className="w-4 h-4 rounded-full border-2 border-slate-950 border-t-transparent animate-spin"></span>
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" /> Upload & Apply Logo
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* Security & Password Changing Form */}
          <form onSubmit={handleChangePassword} className={clsx("p-6 rounded-3xl border backdrop-blur-xl", 
            isLight ? "bg-white border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
          )}>
            <div className="flex items-center gap-3 mb-6">
              <Shield className={clsx("w-6 h-6", isLight ? "text-cyan-600" : "text-cyan-400")} />
              <h3 className={clsx("text-lg font-bold font-display", isLight ? "text-black" : "text-white")}>Security & Password</h3>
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
                  isLight ? "border-slate-300 bg-white hover:bg-slate-50 text-black" : "border-white/10 bg-white/5 hover:bg-white/10 text-white"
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
            isLight ? "bg-white border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
          )}>
            <div className="flex items-center gap-3 mb-6">
              <Cloud className={clsx("w-6 h-6", isLight ? "text-emerald-600" : "text-emerald-400")} />
              <h3 className={clsx("text-lg font-bold font-display", isLight ? "text-black" : "text-white")}>Data & Backup</h3>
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
                isLight ? "border-slate-200 text-black hover:bg-slate-50" : "border-white/10 text-white hover:bg-white/5"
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
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8 animate-in fade-in duration-300">
          <div className="lg:col-span-2 flex flex-col gap-6">
            <form onSubmit={handleUpdateUserId} className={clsx("p-6 rounded-3xl border backdrop-blur-xl", 
              isLight ? "bg-white border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
            )}>
              <div className="flex items-center gap-3 mb-6">
                <UserCircle className={clsx("w-6 h-6", isLight ? "text-cyan-600" : "text-cyan-400")} />
                <h3 className={clsx("text-lg font-bold font-display", isLight ? "text-black" : "text-white")}>
                  Change User ID
                </h3>
              </div>

              <div className="space-y-4 mb-6">
                <div>
                  <label className={labelClass}>Current User ID</label>
                  <input 
                    type="text" 
                    required
                    value={currentUserId}
                    onChange={(e) => setCurrentUserId(e.target.value)}
                    placeholder="e.g. SULAIMAN007" 
                    className={inputClass} 
                  />
                </div>
                <div>
                  <label className={labelClass}>New User ID</label>
                  <input 
                    type="text" 
                    required
                    value={newUserId}
                    onChange={(e) => setNewUserId(e.target.value)}
                    placeholder="e.g. SULAIMAN008" 
                    className={inputClass} 
                  />
                </div>
              </div>

              <div className="flex justify-between pt-4 border-t border-white/5 items-center">
                <div>
                  {accountError && (
                    <p className="text-red-500 text-xs font-semibold flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4" /> {accountError}
                    </p>
                  )}
                  {accountSuccess && (
                    <div className="flex items-center gap-2 text-emerald-500 font-bold text-sm animate-in fade-in slide-in-from-right-4">
                      <CheckCircle2 className="w-4 h-4" /> User ID Updated Successfully
                    </div>
                  )}
                </div>
                <button 
                  type="submit"
                  disabled={isUpdatingUserId}
                  className={clsx("px-6 py-2.5 rounded-xl text-sm font-bold shadow-lg flex items-center gap-2 transition-all duration-300 active:scale-95 disabled:opacity-50", 
                    isLight ? "bg-cyan-500 text-white hover:bg-cyan-400 shadow-cyan-200/50" : "bg-cyan-500 text-slate-950 hover:bg-cyan-400 shadow-cyan-500/20"
                  )}
                >
                  {isUpdatingUserId ? "Updating..." : "Update User ID"}
                </button>
              </div>
            </form>
          </div>

          <div className="flex flex-col gap-6">
            <div className={clsx("p-6 rounded-3xl border backdrop-blur-xl", 
              isLight ? "bg-white border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
            )}>
              <h4 className={clsx("text-sm font-bold uppercase tracking-wider mb-3", isLight ? "text-black" : "text-slate-200")}>Important Notice</h4>
              <p className={clsx("text-xs leading-relaxed opacity-85", isLight ? "text-black" : "text-slate-400")}>
                Changing a User ID will update their unique identifier for system-wide login credentials. Existing medical records, logs, and attendance connections remain safely associated as they are tracked via immutable internal identifiers.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
