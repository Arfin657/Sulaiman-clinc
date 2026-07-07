import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Edit2, KeyRound, Mail, Phone, Calendar, User, Image } from 'lucide-react';
import { clsx } from 'clsx';
import { useRealtimeUpdates } from '../../hooks/useRealtimeUpdates';

const PRESET_AVATARS = [
  { name: 'Male Dr.', url: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=150&q=80' },
  { name: 'Female Dr.', url: 'https://images.unsplash.com/photo-1594824813573-246434de83fb?auto=format&fit=crop&w=150&q=80' },
  { name: 'Male Nurse', url: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=150&q=80' },
  { name: 'Female Nurse', url: 'https://images.unsplash.com/photo-1582750433449-64c37f149c1d?auto=format&fit=crop&w=150&q=80' },
];

export function AdminUsersList({ themeName, roleName }: { themeName: string, roleName: 'Doctor' | 'Nurse' | 'Admin' }) {
  const [usersList, setUsersList] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'all' | 'add'>('all');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [visiblePasswords, setVisiblePasswords] = useState<Record<number, boolean>>({});

  const togglePasswordVisibility = (id: number) => {
    setVisiblePasswords(prev => ({ ...prev, [id]: !prev[id] }));
  };

  // Form States
  const [userId, setUserId] = useState('');
  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [profilePhoto, setProfilePhoto] = useState('');
  const [password, setPassword] = useState('');
  
  const [successMsg, setSuccessMsg] = useState('');

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/users', {
        headers: { 'admin-token': 'sccretd00r' }
      });
      if (res.ok) {
        const data = await res.json();
        setUsersList(data.filter((u: any) => u.role === roleName));
      }
    } catch (e) {
      // quiet error
    }
  };

  useEffect(() => {
    fetchUsers();
    setActiveTab('all');
    handleReset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roleName]);

  useRealtimeUpdates(['users'], () => {
    fetchUsers();
  });

  const handleReset = () => {
    setUserId('');
    setFullName('');
    setAge('');
    setMobile('');
    setEmail('');
    setProfilePhoto('');
    setPassword('');
    setEditingId(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = { 
        userId, 
        role: roleName, 
        fullName, 
        age: age ? parseInt(age, 10) : null, 
        mobileNumber: mobile, 
        password,
        email: email || null,
        profilePhoto: profilePhoto || null
      };
      const url = editingId ? `/api/users/${editingId}` : '/api/users';
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 
          'Content-Type': 'application/json',
          'admin-token': 'sccretd00r'
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setSuccessMsg(editingId ? `${roleName} Updated Successfully` : `${roleName} Added Successfully`);
        setTimeout(() => setSuccessMsg(''), 3000);
        handleReset();
        fetchUsers();
        setActiveTab('all');
      }
    } catch (e) {
      // quiet error
    }
  };

  const handleEdit = (u: any) => {
    setEditingId(u.id);
    setUserId(u.userId);
    setFullName(u.fullName || '');
    setAge(u.age?.toString() || '');
    setMobile(u.mobileNumber || '');
    setEmail(u.email || '');
    setProfilePhoto(u.profilePhoto || '');
    setPassword(''); // leave blank unless resetting
    setActiveTab('add');
  };

  const handleDelete = async (id: number) => {
    if (!confirm(`Are you sure you want to completely delete this ${roleName}?`)) return;
    try {
      const res = await fetch(`/api/users/${id}`, { 
        method: 'DELETE',
        headers: { 'admin-token': 'sccretd00r' }
      });
      if (!res.ok) {
        const errData = await res.json();
        alert(errData.error || `Failed to delete ${roleName}`);
        return;
      }
      fetchUsers();
    } catch (e) {
      // quiet error
    }
  };

  const cardStyle = themeName === 'white' 
    ? 'bg-white border border-slate-200'
    : 'bg-slate-900 border border-slate-800';

  const textStyle = themeName === 'white' ? 'text-slate-800' : 'text-slate-200';
  const labelStyle = themeName === 'white' ? 'text-slate-600' : 'text-slate-400';
  const inputStyle = themeName === 'white'
    ? 'w-full bg-white border border-slate-300 text-slate-900 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500/50'
    : 'w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500/50';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className={`text-2xl font-bold ${textStyle}`}>Manage {roleName}s</h2>
        
        <div className="flex bg-slate-800/10 p-1 rounded-lg border border-slate-700/30">
          <button 
            id="btn-all-users"
            onClick={() => { setActiveTab('all'); handleReset(); }} 
            className={clsx("px-4 py-2 rounded-md text-sm font-semibold transition-colors", activeTab === 'all' ? "bg-slate-800 text-white shadow" : labelStyle)}
          >
            All {roleName}s
          </button>
          <button 
            id="btn-add-user"
            onClick={() => setActiveTab('add')} 
            className={clsx("px-4 py-2 rounded-md text-sm font-semibold transition-colors", activeTab === 'add' ? "bg-blue-600 text-white shadow" : labelStyle)}
          >
            {editingId ? `Edit ${roleName}` : `Add ${roleName}`}
          </button>
        </div>
      </div>

      {successMsg && (
        <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 px-6 py-3 rounded-lg font-medium flex items-center justify-center">
          {successMsg}
        </div>
      )}

      {activeTab === 'add' && (
        <div className={`p-6 rounded-xl ${cardStyle} max-w-2xl mx-auto`}>
          <h3 className={`text-lg font-bold mb-6 ${textStyle} border-b border-slate-200/10 pb-4`}>
            {editingId ? `Edit ${roleName} Profile` : `Register New ${roleName}`}
          </h3>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={`block text-sm font-semibold mb-2 ${labelStyle}`}>Full Name</label>
                <input required type="text" value={fullName} onChange={e => setFullName(e.target.value)} className={inputStyle} />
              </div>
              <div>
                <label className={`block text-sm font-semibold mb-2 ${labelStyle}`}>Age</label>
                <input required type="number" value={age} onChange={e => setAge(e.target.value)} className={inputStyle} />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={`block text-sm font-semibold mb-2 ${labelStyle}`}>Mobile Number</label>
                <input required type="tel" value={mobile} onChange={e => setMobile(e.target.value)} className={inputStyle} />
              </div>
              <div>
                <label className={`block text-sm font-semibold mb-2 ${labelStyle}`}>Email ID</label>
                <input required type="email" value={email} onChange={e => setEmail(e.target.value)} className={inputStyle} placeholder="e.g. name@clinic.com" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={`block text-sm font-semibold mb-2 ${labelStyle}`}>Login User ID (Unique)</label>
                <input required type="text" value={userId} onChange={e => setUserId(e.target.value)} className={inputStyle} placeholder="e.g. RAJATHI456" />
              </div>
              <div>
                <label className={`block text-sm font-semibold mb-2 ${labelStyle}`}>Account Password</label>
                <div className="relative">
                  <KeyRound className="absolute left-3 top-2.5 w-5 h-5 text-slate-500" />
                  <input 
                    type="password" 
                    value={password} 
                    onChange={e => setPassword(e.target.value)} 
                    className={`${inputStyle} pl-10`} 
                    placeholder={editingId ? 'Enter new password or leave blank...' : 'Enter password...'}
                    required={!editingId}
                  />
                </div>
              </div>
            </div>

            {/* Profile Photo / Avatar Picker */}
            <div>
              <label className={`block text-sm font-semibold mb-2 ${labelStyle}`}>Profile Photo</label>
              <div className="space-y-3">
                <div className="flex flex-wrap gap-3">
                  {PRESET_AVATARS.map((av) => (
                    <button
                      key={av.url}
                      type="button"
                      onClick={() => setProfilePhoto(av.url)}
                      className={clsx(
                        "flex items-center gap-2 p-1.5 rounded-lg border text-xs transition-all",
                        profilePhoto === av.url 
                          ? "border-blue-500 bg-blue-500/10 text-blue-500 font-semibold" 
                          : "border-slate-700/50 hover:border-slate-600 text-slate-400"
                      )}
                    >
                      <img src={av.url} alt={av.name} className="w-8 h-8 rounded-full object-cover" referrerPolicy="no-referrer" />
                      <span>{av.name}</span>
                    </button>
                  ))}
                </div>
                <div className="relative">
                  <Image className="absolute left-3 top-2.5 w-5 h-5 text-slate-500" />
                  <input 
                    type="url" 
                    value={profilePhoto} 
                    onChange={e => setProfilePhoto(e.target.value)} 
                    className={`${inputStyle} pl-10`} 
                    placeholder="Or paste custom profile photo URL..." 
                  />
                </div>
              </div>
            </div>
            
            <div className="pt-4 flex gap-4">
              <button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-500 text-white py-3 rounded-lg font-bold transition-colors">
                {editingId ? `Update ${roleName}` : `Create ${roleName} Account`}
              </button>
            </div>
          </form>
        </div>
      )}

      {activeTab === 'all' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {usersList.length === 0 ? (
            <div className={`col-span-full p-12 text-center rounded-xl ${cardStyle} text-slate-500`}>
              No {roleName} records found.
            </div>
          ) : (
            usersList.map((u: any) => {
              const isPasswordVisible = !!visiblePasswords[u.id];
              return (
                <div key={u.id} className={`p-6 rounded-2xl ${cardStyle} shadow-lg transition-all hover:shadow-xl flex flex-col justify-between`}>
                  {/* Top Header Section */}
                  <div className="flex items-start gap-4 mb-4 pb-4 border-b border-slate-700/20">
                    <img 
                      src={u.profilePhoto || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80"} 
                      alt={u.fullName} 
                      className="w-16 h-16 rounded-full object-cover border-2 border-blue-500/50 shadow-inner"
                      referrerPolicy="no-referrer"
                    />
                    <div className="flex-1 min-w-0">
                      <h3 className={`text-lg font-bold truncate ${textStyle}`}>{u.fullName || "Unnamed User"}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-500 border border-blue-500/20">
                          {u.role}
                        </span>
                        <span className="text-xs text-slate-400 font-mono">
                          Age: {u.age || "N/A"} yrs
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Body - Detailed Account Information */}
                  <div className="space-y-3 text-sm">
                    {/* User ID */}
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 font-medium flex items-center gap-1.5">
                        <User className="w-4 h-4 text-slate-500" /> User ID:
                      </span>
                      <span className="text-blue-500 font-mono font-bold tracking-wider">{u.userId}</span>
                    </div>

                    {/* Mobile */}
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 font-medium flex items-center gap-1.5">
                        <Phone className="w-4 h-4 text-slate-500" /> Mobile:
                      </span>
                      <span className={`font-mono ${textStyle}`}>{u.mobileNumber || "N/A"}</span>
                    </div>

                    {/* Email */}
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 font-medium flex items-center gap-1.5">
                        <Mail className="w-4 h-4 text-slate-500" /> Email ID:
                      </span>
                      <span className={`truncate max-w-[180px] font-mono text-xs ${textStyle}`} title={u.email}>
                        {u.email || "N/A"}
                      </span>
                    </div>

                    {/* Password */}
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 font-medium flex items-center gap-1.5">
                        <KeyRound className="w-4 h-4 text-slate-500" /> Password:
                      </span>
                      <div className="flex items-center gap-2">
                        <span className={`font-mono font-bold tracking-wider ${textStyle}`}>
                          {isPasswordVisible ? (u.plainPassword || 'Sulaiman007') : '••••••••'}
                        </span>
                        <button
                          type="button"
                          onClick={() => togglePasswordVisibility(u.id)}
                          className="px-2 py-0.5 rounded text-[10px] bg-blue-500/10 text-blue-500 hover:bg-blue-500/20 transition-all font-semibold border border-blue-500/20"
                          title={isPasswordVisible ? "Hide Password" : "Show Password"}
                        >
                          {isPasswordVisible ? "Hide" : "Show"}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Actions Section */}
                  <div className="mt-6 pt-4 border-t border-slate-700/20 flex gap-2 justify-end">
                    <button 
                      onClick={() => handleEdit(u)} 
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-700 text-slate-300 hover:bg-slate-800/50 hover:text-blue-400 flex items-center gap-1.5 transition-colors"
                      title="Edit Account Details"
                    >
                      <Edit2 className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button 
                      onClick={() => handleDelete(u.id)} 
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-red-500/20 text-red-400 hover:bg-red-500/10 hover:text-red-300 flex items-center gap-1.5 transition-colors"
                      title={`Delete ${roleName}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
