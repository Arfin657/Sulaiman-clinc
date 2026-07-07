import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Search, Info, CalendarDays, Download, Plus, Edit2, Trash2 } from 'lucide-react';
import { clsx } from 'clsx';
import type { Theme, Role } from '../types';
import { format } from 'date-fns';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { useRealtimeUpdates } from '../hooks/useRealtimeUpdates';
import { useTheme } from '../context/ThemeContext';
import { getLogoBase64 } from '../utils/pdfHelpers';
import { drawPdfHeader } from '../utils/pdfGenerator';

export function NursesView({ theme, role, user }: { theme: Theme; role?: Role; user?: any }) {
  const { logoUrl } = useTheme();
  const [nursesList, setNursesList] = useState<any[]>([]);
  const [attendanceList, setAttendanceList] = useState<any[]>([]);
  const [attFromDate, setAttFromDate] = useState('');
  const [attToDate, setAttToDate] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'attendance' | 'add'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewingNurse, setViewingNurse] = useState<any>(null);

  // Current Logged-In User for Activity Logs
  const [currentUser, setCurrentUser] = useState<any>(user || (() => {
    try {
      const saved = localStorage.getItem('clinic_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  }));

  // Attendance Edit/Delete states
  const [attendanceToDelete, setAttendanceToDelete] = useState<any | null>(null);
  const [attendanceToEdit, setAttendanceToEdit] = useState<any | null>(null);

  // Admin form state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [userId, setUserId] = useState('');
  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [profilePhoto, setProfilePhoto] = useState('');
  const [password, setPassword] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const isLight = theme === 'white';

  const fetchData = async () => {
    try {
      const [nursesRes, attRes] = await Promise.all([
        fetch('/api/directory/nurses'),
        fetch('/api/attendance')
      ]);
      if (nursesRes.ok) {
        const data = await nursesRes.json();
        setNursesList(data);
      }
      if (attRes.ok) {
        const data = await attRes.json();
        setAttendanceList(data);
      }
    } catch (e: any) {
      if (e.message && e.message.includes('Failed to fetch')) return;
      
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useRealtimeUpdates(['users', 'attendance'], () => {
    fetchData();
  });

  const cardStyle = isLight ? 'bg-white/60 border text-slate-800 border-slate-200/60 shadow-slate-200/50' : 'bg-white/5 border border-white/10 text-white';
  const textStyle = isLight ? 'text-slate-800' : 'text-slate-200';
  const labelStyle = isLight ? 'text-slate-600' : 'text-slate-400';
  const inputStyle = isLight
    ? 'w-full bg-white border border-slate-300 text-slate-900 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500/50 outline-none'
    : 'w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500/50 outline-none';

  const handleResetForm = () => {
    setUserId('');
    setFullName('');
    setAge('');
    setMobile('');
    setEmail('');
    setProfilePhoto('');
    setPassword('');
    setEditingId(null);
  };

  const handleSaveNurse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (role !== 'admin') return;
    try {
      const payload = { 
        userId, 
        role: 'Nurse', 
        fullName, 
        age: age ? parseInt(age, 10) : null, 
        mobileNumber: mobile, 
        email, 
        profilePhoto, 
        password 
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
        setSuccessMsg(editingId ? `Nurse Updated Successfully` : `Nurse Added Successfully`);
        setTimeout(() => setSuccessMsg(''), 3000);
        handleResetForm();
        fetchData();
        setActiveTab('all');
      }
    } catch (e) {
      
    }
  };

  const handleEdit = (n: any) => {
    setEditingId(n.id);
    setUserId(n.userId);
    setFullName(n.fullName);
    setAge(n.age?.toString() || '');
    setMobile(n.mobileNumber || '');
    setEmail(n.email || '');
    setProfilePhoto(n.profilePhoto || '');
    setPassword('');
    setActiveTab('add');
    setViewingNurse(null);
  };

  const handleDelete = async (id: number) => {
    if (role !== 'admin') return;
    if (!confirm(`Are you sure you want to delete this Nurse?`)) return;
    try {
      const res = await fetch(`/api/users/${id}`, { 
        method: 'DELETE',
        headers: { 'admin-token': 'sccretd00r' }
      });
      if (!res.ok) {
        const errData = await res.json();
        alert(errData.error || "Failed to delete Nurse");
        return;
      }
      fetchData();
    } catch (e) {
      
    }
  };

  const handleViewProfile = (nurse: any) => {
    setViewingNurse(nurse);
    setActiveTab('all');
  };

  // derived lists
  const filteredNurses = useMemo(() => nursesList.filter(n => 
    n.fullName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    n.userId?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    n.mobileNumber?.includes(searchQuery)
  ), [nursesList, searchQuery]);

  const nurseAttendance = useMemo(() => attendanceList.filter(a => {
    if (!viewingNurse || Number(a.userId) !== Number(viewingNurse.id)) return false;
    
    if (attFromDate || attToDate) {
      const attDate = new Date(a.attendanceDate);
      if (attFromDate && attDate < new Date(attFromDate)) return false;
      if (attToDate) {
        const toDateObj = new Date(attToDate);
        toDateObj.setHours(23, 59, 59, 999);
        if (attDate > toDateObj) return false;
      }
    }
    return true;
  }), [attendanceList, viewingNurse, attFromDate, attToDate]);

  const handleDownloadPDF = async () => {
    if (!viewingNurse) return;
    
    const doc = new jsPDF({ compress: true });
    
    let currentY = await drawPdfHeader(doc, logoUrl);

    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42); // slate-900
    doc.text('Nurse Profile Report', 105, currentY, { align: 'center' });
    currentY += 8;
    
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`Generated: ${format(new Date(), 'dd MMM yyyy, hh:mm a')}`, 105, currentY, { align: 'center' });
    currentY += 12;
    
    // Nurse Info
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text('Nurse Details', 14, currentY);
    currentY += 6;
    
    autoTable(doc, {
      startY: currentY,
      head: [['Field', 'Value']],
      body: [
        ['Full Name', viewingNurse.fullName || 'N/A'],
        ['User ID', viewingNurse.userId || 'N/A'],
        ['Role', viewingNurse.role || 'N/A'],
        ['Age', viewingNurse.age ? `${viewingNurse.age} yrs` : 'N/A'],
        ['Mobile Number', viewingNurse.mobileNumber || 'N/A'],
        ['Email ID', viewingNurse.email || 'N/A'],
      ],
      theme: 'grid',
      headStyles: { fillColor: [6, 182, 212] }
    });
    
    // Attendance
    let finalY = (doc as any).lastAutoTable.finalY || 50;
    
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text('Attendance History', 14, finalY + 15);
    
    const attBody = nurseAttendance.map(a => {
      const parsedD = a.attendanceDate ? new Date(a.attendanceDate) : null;
      const dStr = parsedD && !isNaN(parsedD.getTime()) ? parsedD.toLocaleDateString() : '--';
      const loginD = a.loginTime ? new Date(a.loginTime) : null;
      const loginStr = loginD && !isNaN(loginD.getTime()) ? loginD.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }) : '-';
      const logoutD = a.logoutTime ? new Date(a.logoutTime) : null;
      const logoutStr = logoutD && !isNaN(logoutD.getTime()) ? logoutD.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }) : '-';
      return [dStr, a.status, loginStr, logoutStr, a.reason || '-'];
    });
    
    autoTable(doc, {
      startY: finalY + 20,
      head: [['Date', 'Status', 'Login Time', 'Logout Time', 'Reason']],
      body: attBody.length > 0 ? attBody : [['No records', '', '', '', '']],
      theme: 'striped',
      headStyles: { fillColor: [6, 182, 212] }
    });
    
    doc.save(`${viewingNurse.fullName.replace(/\s+/g, '_')}_Profile.pdf`);
  };

  return (
    <div className="flex flex-col gap-6 lg:gap-8 h-full">
      <div className="flex justify-between items-center">
        <div>
          <h2 className={clsx("text-3xl font-display font-bold tracking-tight", isLight ? "text-black" : "text-white")}>Nurse Details</h2>
          <p className={clsx("text-sm mt-1", isLight ? "text-black" : "text-slate-400")}>View nursing staff profiles and attendance</p>
        </div>
        
        <div className="flex bg-slate-800/10 p-1 rounded-lg border border-slate-500/30">
          <button 
            onClick={() => { setActiveTab('all'); setViewingNurse(null); }} 
            className={clsx("px-4 py-2 rounded-md text-sm font-semibold transition-colors", activeTab === 'all' ? (isLight ? "bg-white text-black shadow" : "bg-slate-800 text-white shadow") : labelStyle)}
          >
            All Nurses
          </button>
          {role === 'admin' && (
            <button 
              onClick={() => { setActiveTab('add'); handleResetForm(); setViewingNurse(null); }} 
              className={clsx("px-4 py-2 rounded-md text-sm font-semibold transition-colors", activeTab === 'add' ? "bg-blue-600 text-white shadow" : labelStyle)}
            >
              {editingId ? `Edit Nurse` : `Add Nurse`}
            </button>
          )}
        </div>
      </div>

      {successMsg && (
        <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 px-6 py-3 rounded-lg font-medium flex items-center justify-center">
          {successMsg}
        </div>
      )}

      {activeTab === 'add' && role === 'admin' ? (
        <div className={`p-6 rounded-xl ${cardStyle} max-w-2xl mx-auto w-full`}>
          <h3 className={`text-lg font-bold mb-6 ${textStyle} border-b border-slate-200/10 pb-4`}>
            {editingId ? `Edit Nurse Profile` : `Register New Nurse`}
          </h3>
          <form onSubmit={handleSaveNurse} className="space-y-4">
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
                <label className={`block text-sm font-semibold mb-2 ${labelStyle}`}>User ID</label>
                <input required type="text" value={userId} onChange={e => setUserId(e.target.value)} className={inputStyle} />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={`block text-sm font-semibold mb-2 ${labelStyle}`}>Email ID</label>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="nurse@example.com" className={inputStyle} />
              </div>
              <div>
                <label className={`block text-sm font-semibold mb-2 ${labelStyle}`}>Profile Photo URL</label>
                <input type="url" value={profilePhoto} onChange={e => setProfilePhoto(e.target.value)} placeholder="https://images.unsplash.com/..." className={inputStyle} />
              </div>
            </div>
            
            <div>
              <label className={`block text-sm font-semibold mb-2 ${labelStyle}`}>Password</label>
              <input 
                type="password" 
                value={password} 
                onChange={e => setPassword(e.target.value)} 
                required={!editingId}
                placeholder={editingId ? "Leave blank to keep current" : "Create password"}
                className={inputStyle} 
              />
            </div>
            
            <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-slate-200/10">
              <button type="button" onClick={() => { setActiveTab('all'); handleResetForm(); setViewingNurse(null); }} className={`px-4 py-2 rounded-lg font-semibold ${labelStyle} hover:bg-slate-500/10 transition-colors`}>
                Cancel
              </button>
              <button type="submit" className="px-6 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-bold shadow-lg transition-all active:scale-95">
                {editingId ? 'Save Changes' : 'Register Nurse'}
              </button>
            </div>
          </form>
        </div>
      ) : viewingNurse ? (
        <div className="space-y-6">
          <div className="flex justify-between items-center mb-2">
            <button onClick={() => setViewingNurse(null)} className={`text-sm ${isLight ? 'text-blue-600' : 'text-blue-400'} font-bold hover:underline`}>
              &larr; Back to Nurses List
            </button>
            <button 
              onClick={handleDownloadPDF}
              className={clsx("px-4 py-2 rounded-lg text-sm font-bold shadow-lg flex items-center gap-2 transition-all hover:scale-105 active:scale-95", 
                isLight ? "bg-slate-800 text-white" : "bg-white text-slate-900"
              )}
            >
              <Download className="w-4 h-4" /> Download Profile PDF
            </button>
          </div>
          
          <div className={`p-6 rounded-xl ${cardStyle}`}>
            <div className="flex items-center gap-6 mb-8">
              <div className="w-24 h-24 rounded-2xl bg-gradient-to-tr from-blue-500 to-cyan-500 overflow-hidden shrink-0">
                <img 
                  src={viewingNurse.profilePhoto || "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?q=80&w=2070&auto=format&fit=crop"} 
                  alt={viewingNurse.fullName} 
                  className="w-full h-full object-cover" 
                  referrerPolicy="no-referrer"
                  onError={(e) => { e.currentTarget.src = "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?q=80&w=2070&auto=format&fit=crop"; }}
                />
              </div>
              <div>
                <h3 className={`text-2xl font-bold ${textStyle}`}>{viewingNurse.fullName}</h3>
                <p className={`text-sm ${labelStyle} mb-2`}>User ID: {viewingNurse.userId}</p>
                <div className="flex items-center gap-2">
                   <span className="px-3 py-1 text-xs font-bold rounded-full bg-emerald-500/20 text-emerald-500">
                     Active Employee
                   </span>
                </div>
              </div>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
               <div>
                  <label className={`block text-xs font-bold uppercase tracking-wider mb-1 ${labelStyle}`}>Age</label>
                  <div className={`font-medium ${textStyle}`}>{viewingNurse.age || 'N/A'} yrs</div>
               </div>
               <div>
                  <label className={`block text-xs font-bold uppercase tracking-wider mb-1 ${labelStyle}`}>Mobile Number</label>
                  <div className={`font-medium ${textStyle}`}>{viewingNurse.mobileNumber || 'N/A'}</div>
               </div>
               <div>
                  <label className={`block text-xs font-bold uppercase tracking-wider mb-1 ${labelStyle}`}>Email ID</label>
                  <div className={`font-medium ${textStyle}`}>{viewingNurse.email || 'N/A'}</div>
               </div>
            </div>

             <div className="border-t border-slate-500/20 pt-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
                  <h4 className={`text-lg font-bold flex items-center gap-2 ${textStyle}`}>
                    <CalendarDays className="w-5 h-5" /> Attendance History
                  </h4>
                  <div className="flex items-center gap-2">
                    <input 
                      type="date" 
                      value={attFromDate}
                      onChange={(e) => setAttFromDate(e.target.value)}
                      className={clsx("rounded-lg px-3 py-1.5 text-sm border focus:outline-none", isLight ? "bg-white border-slate-200" : "bg-slate-900 border-white/10")}
                    />
                    <span className={isLight ? "text-black" : "text-slate-400"}>to</span>
                    <input 
                      type="date" 
                      value={attToDate}
                      onChange={(e) => setAttToDate(e.target.value)}
                      className={clsx("rounded-lg px-3 py-1.5 text-sm border focus:outline-none", isLight ? "bg-white border-slate-200" : "bg-slate-900 border-white/10")}
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {nurseAttendance.map((att: any) => {
                    const d = att.attendanceDate ? new Date(att.attendanceDate) : null;
                    const day = d ? String(d.getDate()).padStart(2, '0') : '--';
                    const month = d ? String(d.getMonth() + 1).padStart(2, '0') : '--';
                    const year = d ? d.getFullYear() : '----';
                    const dateStr = d && !isNaN(d.getTime()) ? `${day}-${month}-${year}` : '--';

                    const loginD = att.loginTime ? new Date(att.loginTime) : null;
                    const loginStr = loginD && !isNaN(loginD.getTime()) ? loginD.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }) : 'N/A';

                    return (
                      <div 
                        key={att.id} 
                        className={clsx(
                          "p-5 rounded-2xl border flex flex-col justify-between transition-all duration-300 relative group overflow-hidden",
                          isLight 
                            ? "bg-slate-50 border-slate-200/80 hover:bg-slate-100 hover:shadow-md hover:shadow-slate-200/40" 
                            : "bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20"
                        )}
                      >
                        <div className="space-y-3">
                          <div className="flex justify-between items-start">
                            <div>
                              <p className={clsx("text-[10px] font-bold uppercase tracking-wider", isLight ? "text-slate-400" : "text-black")}>Date</p>
                              <p className={clsx("text-base font-semibold font-mono", isLight ? "text-black" : "text-slate-200")}>{dateStr}</p>
                            </div>
                            
                            <span className={clsx("px-3 py-1 text-xs font-bold rounded-full uppercase tracking-wider", 
                              att.status === 'Present' 
                                ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20" 
                                : "bg-rose-500/10 text-rose-500 border border-rose-500/20"
                            )}>
                              {att.status}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-500/10">
                            <div>
                              <p className={clsx("text-[10px] font-bold uppercase tracking-wider", isLight ? "text-slate-400" : "text-black")}>Status</p>
                              <p className={clsx("text-sm font-bold", att.status === 'Present' ? "text-emerald-500" : "text-rose-500")}>
                                {att.status}
                              </p>
                            </div>

                            {att.status === 'Present' ? (
                              <div>
                                <p className={clsx("text-[10px] font-bold uppercase tracking-wider", isLight ? "text-slate-400" : "text-black")}>Time</p>
                                <p className={clsx("text-sm font-semibold", isLight ? "text-black" : "text-slate-200")}>
                                  {loginStr}
                                </p>
                              </div>
                            ) : (
                              <div>
                                <p className={clsx("text-[10px] font-bold uppercase tracking-wider", isLight ? "text-slate-400" : "text-black")}>Reason</p>
                                <p className={clsx("text-sm font-medium italic", isLight ? "text-black" : "text-slate-300")}>
                                  {att.reason || 'Medical Leave'}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>

                        {role === 'admin' && (
                          <div className="flex justify-end gap-2 mt-4 pt-3 border-t border-slate-500/10">
                            <button 
                              onClick={() => setAttendanceToEdit(att)}
                              className="px-3 py-1.5 rounded-lg bg-blue-500/10 text-blue-500 hover:bg-blue-500 hover:text-white transition-all text-xs font-semibold flex items-center gap-1"
                              title="Edit Attendance"
                            >
                              <Edit2 className="w-3.5 h-3.5" /> Edit
                            </button>
                            {role === 'admin' && (
                              <button 
                                onClick={() => setAttendanceToDelete(att)}
                                className="px-3 py-1.5 rounded-lg bg-rose-500/10 text-rose-500 hover:bg-rose-500 hover:text-white transition-all text-xs font-semibold flex items-center gap-1"
                                title="Delete Attendance"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Delete
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {nurseAttendance.length === 0 && (
                    <div className="col-span-2 p-8 text-center text-slate-500 italic">
                      No attendance records logged for this nurse.
                    </div>
                  )}
                </div>
             </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className={clsx("flex justify-between items-center mb-2 px-1", isLight ? "text-black" : "text-white")}>
            <div className={clsx("flex items-center gap-2 px-4 py-2.5 rounded-full border w-full max-w-sm backdrop-blur-md",
              isLight ? "bg-white border-slate-200" : "bg-white/5 border-white/10"
            )}>
              <Search className={clsx("w-4 h-4", isLight ? "text-slate-400" : "text-black")} />
              <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search nurses by Name or ID..." className={clsx("bg-transparent text-sm w-full focus:outline-none", 
                isLight ? "text-black placeholder:text-slate-400" : "text-white placeholder:text-black"
              )} />
            </div>
          </div>

          <div className={`rounded-xl overflow-x-auto card-backdrop ${cardStyle}`}>
            <table className="w-full text-left border-collapse text-sm whitespace-nowrap">
              <thead>
                <tr className={`${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-800/50 border-slate-700/50'} border-b text-xs uppercase tracking-wider ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                  <th className="p-4 font-semibold">Photo</th>
                  <th className="p-4 font-semibold">Nurse Name</th>
                  <th className="p-4 font-semibold">User ID</th>
                  <th className="p-4 font-semibold">Mobile Number</th>
                  <th className="p-4 font-semibold">Email ID</th>
                  <th className="p-4 font-semibold">Current Status</th>
                  <th className="p-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isLight ? 'divide-slate-200' : 'divide-slate-700/30'}`}>
                {filteredNurses.map((u: any) => (
                  <tr key={u.id} className={isLight ? "hover:bg-slate-50 transition-colors" : "hover:bg-slate-800/20 transition-colors"}>
                    <td className="p-4">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-500 to-cyan-500 overflow-hidden shrink-0 shadow-inner border border-slate-200/20">
                        <img 
                          src={u.profilePhoto || "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?q=80&w=2070&auto=format&fit=crop"} 
                          alt={u.fullName} 
                          className="w-full h-full object-cover" 
                          referrerPolicy="no-referrer"
                          onError={(e) => { e.currentTarget.src = "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?q=80&w=2070&auto=format&fit=crop"; }}
                        />
                      </div>
                    </td>
                    <td className={`p-4 font-semibold ${textStyle}`}>{u.fullName}</td>
                    <td className="p-4 text-blue-500 font-mono font-bold tracking-wider">{u.userId}</td>
                    <td className={`p-4 font-mono ${labelStyle}`}>{u.mobileNumber || 'N/A'}</td>
                    <td className={`p-4 ${labelStyle}`}>{u.email || 'N/A'}</td>
                    <td className="p-4">
                      <span className={clsx("px-2.5 py-1 text-[11px] font-bold rounded-full uppercase tracking-wider inline-block",
                        u.status === 'Active' || u.status === undefined
                          ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                          : "bg-amber-500/10 text-amber-600 border border-amber-500/20"
                      )}>
                        {u.status || 'Active'}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex justify-end items-center gap-1">
                        {(role === 'admin' || role === 'doctor') && (
                          <button onClick={() => handleEdit(u)} className="p-2 text-slate-400 hover:text-blue-500 transition-colors" title="Edit Nurse">
                            <Edit2 className="w-5 h-5 mx-auto" />
                          </button>
                        )}
                        {role === 'admin' && (
                          <button onClick={() => handleDelete(u.id)} className="p-2 text-slate-400 hover:text-red-500 transition-colors" title="Delete Nurse">
                            <Trash2 className="w-5 h-5 mx-auto" />
                          </button>
                        )}
                        
                        <button onClick={() => handleViewProfile(u)} className="p-2 text-slate-400 hover:text-emerald-500 transition-colors" title="View Profile & Download PDF">
                          <Info className="w-5 h-5 mx-auto" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredNurses.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-500 italic"></td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Delete Confirmation Popup Modal */}
      {attendanceToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className={clsx("p-6 rounded-3xl border w-full max-w-md shadow-2xl animate-in zoom-in-95 duration-200", 
            isLight ? "bg-white border-slate-200 text-black" : "bg-slate-900 border-white/10 text-white"
          )}>
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center mb-4">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className={clsx("text-xl font-bold mb-2", isLight ? "text-slate-900" : "text-white")}>
              Delete Attendance Record
            </h3>
            <p className={clsx("text-sm mb-6", isLight ? "text-black" : "text-slate-400")}>
              Are you sure you want to delete this attendance record?
            </p>
            
            <div className="flex gap-3 justify-end">
              <button 
                onClick={() => setAttendanceToDelete(null)}
                className={clsx("px-4 py-2 rounded-xl text-sm font-semibold border transition-colors", 
                  isLight ? "bg-slate-100 text-black border-slate-200 hover:bg-slate-200" : "bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10"
                )}
              >
                Cancel
              </button>
              <button 
                onClick={async () => {
                  const attId = attendanceToDelete.id;
                  setAttendanceToDelete(null);
                  try {
                    const res = await fetch(`/api/attendance/${attId}?adminName=${encodeURIComponent(currentUser?.fullName || 'Admin')}&adminUserId=${currentUser?.id || ''}`, {
                      method: 'DELETE',
                      headers: {
                        'admin-token': 'sccretd00r'
                      }
                    });
                    if (res.ok) {
                      setAttendanceList(prev => prev.filter(a => a.id !== attId));
                      setSuccessMsg("Attendance record deleted successfully.");
                      setTimeout(() => setSuccessMsg(''), 3000);
                    } else {
                      const err = await res.json();
                      alert(err.error || "Failed to delete record");
                    }
                  } catch (e) {
                    console.error(e);
                  }
                }}
                className="px-5 py-2 rounded-xl text-sm font-bold bg-rose-500 hover:bg-rose-600 text-white shadow-lg transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Attendance Modal */}
      {attendanceToEdit && (
        <EditAttendanceModal 
          attendance={attendanceToEdit} 
          onClose={() => setAttendanceToEdit(null)} 
          isLight={isLight} 
          currentUser={currentUser} 
          setAttendanceList={setAttendanceList} 
          setSuccessMsg={setSuccessMsg} 
        />
      )}
    </div>
  );
}

function EditAttendanceModal({ 
  attendance, 
  onClose, 
  isLight, 
  currentUser, 
  setAttendanceList, 
  setSuccessMsg 
}: { 
  attendance: any; 
  onClose: () => void; 
  isLight: boolean; 
  currentUser: any; 
  setAttendanceList: React.Dispatch<React.SetStateAction<any[]>>; 
  setSuccessMsg: (msg: string) => void;
}) {
  const [status, setStatus] = useState<string>(attendance.status || 'Present');
  const [reason, setReason] = useState<string>(attendance.reason || 'Sick Leave');
  const [dateStr, setDateStr] = useState<string>(() => {
    if (!attendance.attendanceDate) return '';
    const d = new Date(attendance.attendanceDate);
    if (isNaN(d.getTime())) return '';
    return format(d, 'yyyy-MM-dd');
  });
  const [timeStr, setTimeStr] = useState<string>(() => {
    if (!attendance.loginTime) return '';
    const d = new Date(attendance.loginTime);
    if (isNaN(d.getTime())) return '';
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
  });
  const [isSaving, setIsSaving] = useState(false);

  const cardStyle = isLight ? 'bg-white border-slate-200 text-slate-800' : 'bg-slate-900 border-white/10 text-white';
  const inputStyle = isLight
    ? 'w-full bg-white border border-slate-300 text-slate-900 rounded-xl px-4 py-2 focus:ring-2 focus:ring-blue-500/50 outline-none text-sm font-medium'
    : 'w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-4 py-2 focus:ring-2 focus:ring-blue-500/50 outline-none text-sm font-medium';

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      let attendanceDate = dateStr ? new Date(dateStr) : new Date();
      let loginTime: Date | null = null;
      if (status === 'Present') {
        loginTime = new Date(attendanceDate);
        if (timeStr) {
          const [hrs, mins] = timeStr.split(':').map(Number);
          loginTime.setHours(hrs, mins, 0, 0);
        } else {
          loginTime.setHours(9, 0, 0, 0);
        }
      }

      const payload = {
        status,
        reason: status === 'Absent' ? reason : null,
        attendanceDate: attendanceDate.toISOString(),
        loginTime: loginTime ? loginTime.toISOString() : null,
        logoutTime: null
      };

      const res = await fetch(`/api/attendance/${attendance.id}?adminName=${encodeURIComponent(currentUser?.fullName || 'Admin')}&adminUserId=${currentUser?.id || ''}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'admin-token': 'sccretd00r'
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const updated = await res.json();
        setAttendanceList(prev => prev.map(item => item.id === updated.id ? updated : item));
        setSuccessMsg("Attendance record updated successfully.");
        setTimeout(() => setSuccessMsg(''), 3000);
        onClose();
      } else {
        const err = await res.json();
        alert(err.error || "Failed to update attendance record");
      }
    } catch (err) {
      console.error(err);
    }
    setIsSaving(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className={`p-6 rounded-3xl border w-full max-w-md shadow-2xl animate-in zoom-in-95 duration-200 ${cardStyle}`}>
        <h3 className="text-xl font-bold mb-4">Edit Attendance Record</h3>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider mb-1 opacity-70">Date</label>
            <input 
              required 
              type="date" 
              value={dateStr} 
              onChange={e => setDateStr(e.target.value)} 
              className={inputStyle} 
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider mb-1 opacity-70">Status</label>
            <select 
              value={status} 
              onChange={e => setStatus(e.target.value)} 
              className={inputStyle}
            >
              <option value="Present">Present</option>
              <option value="Absent">Absent</option>
            </select>
          </div>

          {status === 'Present' ? (
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider mb-1 opacity-70">Present Time</label>
              <input 
                type="time" 
                value={timeStr} 
                onChange={e => setTimeStr(e.target.value)} 
                className={inputStyle} 
              />
            </div>
          ) : (
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider mb-1 opacity-70">Absent Reason</label>
              <select 
                value={reason} 
                onChange={e => setReason(e.target.value)} 
                className={inputStyle}
              >
                <option value="Sick Leave">Sick Leave</option>
                <option value="Personal Leave">Personal Leave</option>
                <option value="Emergency Leave">Emergency Leave</option>
                <option value="Maternity / Paternity Leave">Maternity / Paternity Leave</option>
                <option value="Medical Leave">Medical Leave</option>
                <option value="Other">Other</option>
              </select>
            </div>
          )}

          <div className="flex gap-3 justify-end pt-4 border-t border-slate-500/10 mt-6">
            <button 
              type="button" 
              onClick={onClose} 
              className={clsx("px-4 py-2 rounded-xl text-sm font-semibold border transition-colors", 
                isLight ? "bg-slate-100 text-black border-slate-200 hover:bg-slate-200" : "bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10"
              )}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              disabled={isSaving}
              className="px-5 py-2 rounded-xl text-sm font-bold bg-blue-600 hover:bg-blue-500 text-white shadow-lg transition-colors"
            >
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
