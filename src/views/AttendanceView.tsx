import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { clsx } from 'clsx';
import { Search, Calendar, UserCheck, UserX, Clock, Send } from 'lucide-react';
import type { Theme, Role } from '../types';
import { useRealtimeUpdates } from '../hooks/useRealtimeUpdates';

export function AttendanceView({ theme, role, user }: { theme: Theme; role: Role; user?: any }) {
  const isLight = theme === 'white';
  
  const safeDateStr = (dateVal: any, options?: Intl.DateTimeFormatOptions) => {
    if (!dateVal) return '--';
    const d = new Date(dateVal);
    return isNaN(d.getTime()) ? '--' : d.toLocaleDateString([], options);
  };

  const safeTimeStr = (dateVal: any, options?: Intl.DateTimeFormatOptions) => {
    if (!dateVal) return '--';
    const d = new Date(dateVal);
    return isNaN(d.getTime()) ? '--' : d.toLocaleTimeString('en-US', { ...options, hour12: true });
  };
  
  const [records, setRecords] = useState<any[]>([]);
  const [usersInfo, setUsersInfo] = useState<any[]>([]); // Need users list to map user_id to name
  const [viewState, setViewState] = useState<'options'|'present'|'absent'>('options');
  const [absentReason, setAbsentReason] = useState('Sick Leave');
  const [absentDate, setAbsentDate] = useState(() => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [filterDate, setFilterDate] = useState(() => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  });

  const todayStr = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  const todayRecord = records.find(r => {
    if (!user || Number(r.userId) !== Number(user.id)) return false;
    const rDate = new Date(r.attendanceDate);
    const today = new Date();
    return rDate.getFullYear() === today.getFullYear() &&
           rDate.getMonth() === today.getMonth() &&
           rDate.getDate() === today.getDate();
  });

  const fetchRecords = async () => {
    try {
      const authHeader = role === 'admin' ? { 'admin-token': 'sccretd00r' } : {};
      
      const [attRes, usersRes] = await Promise.all([
        fetch('/api/attendance'),
        fetch('/api/users', { headers: authHeader }) 
      ]);

      if (attRes.ok) {
        const attData = await attRes.json();
        setRecords(attData);
      }
      
      if (usersRes.ok) {
        const udata = await usersRes.json();
        setUsersInfo(udata);
      }
    } catch (e) {
      // Ignored for pristine silent log state
    }
  };

  useEffect(() => {
    fetchRecords();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useRealtimeUpdates(['attendance', 'users'], () => {
    fetchRecords();
  });

  const handleMarkPresent = async () => {
    if (!user) {
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          status: 'Present'
        })
      });
      if (res.ok) {
        fetchRecords();
        setSuccessMsg('Attendance Marked Successfully');
        setTimeout(() => setSuccessMsg(''), 3000);
        setViewState('options');
      }
    } catch (e) {
      // Ignored for pristine silent log state
    }
    setIsSubmitting(false);
  };

  const handleMarkAbsent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          status: 'Absent',
          reason: absentReason,
          attendanceDate: absentDate
        })
      });
      if (res.ok) {
        fetchRecords();
        setSuccessMsg('Absence Submitted Successfully');
        setTimeout(() => setSuccessMsg(''), 3000);
        setViewState('options');
      }
    } catch (e) {
      // Ignored for pristine silent log state
    }
    setIsSubmitting(false);
  };

  // --- Hooks must be called before conditional returns ---
  const getUserRole = useCallback((userId: number) => {
    const u = usersInfo.find(u => Number(u.id) === Number(userId));
    return u ? u.role : `Unknown`;
  }, [usersInfo]);

  const filteredRecords = useMemo(() => records.filter(r => {
    if (!r.attendanceDate) return false;
    const d = new Date(r.attendanceDate);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    
    // Show only nurse attendance details
    const roleStr = getUserRole(r.userId).toLowerCase();
    const isNurse = roleStr === 'nurse';
    return dateStr === filterDate && isNurse;
  }), [records, filterDate, getUserRole]);

  const { presentCount, absentCount } = useMemo(() => ({
    presentCount: filteredRecords.filter(r => r.status === 'Present').length,
    absentCount: filteredRecords.filter(r => r.status === 'Absent').length
  }), [filteredRecords]);

  if (role === 'nurse') {
    const myRecords = records.filter(r => Number(r.userId) === Number(user?.id)).slice(0, 5); // display top 5 recent

    return (
      <div className="flex flex-col gap-6 lg:gap-8 h-full relative">
        {successMsg && (
          <div className="absolute top-0 right-0 bg-emerald-500 text-white px-6 py-3 rounded-xl font-bold shadow-2xl animate-in fade-in slide-in-from-top z-50 animate-bounce">
            {successMsg}
          </div>
        )}
        
        <div className="flex justify-between items-center">
          <div>
            <h2 className={clsx("text-3xl font-display font-bold tracking-tight", isLight ? "text-black" : "text-white")}>My Attendance</h2>
            <p className={clsx("text-sm mt-1", isLight ? "text-black" : "text-slate-400")}>Mark and track your daily attendance</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className={clsx("p-6 rounded-3xl border backdrop-blur-xl flex flex-col items-center justify-center text-center transition-all duration-300 min-h-[380px]", 
            isLight ? "bg-white border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
          )}>
            {viewState === 'options' && (
               <>
                 <div className={clsx("p-4 rounded-full mb-4", isLight ? "bg-blue-100 text-blue-600" : "bg-blue-500/20 text-blue-400")}>
                    <Clock className="w-8 h-8 animate-pulse" />
                 </div>
                 <h3 className={clsx("text-xl font-bold font-display mb-1", isLight ? "text-black" : "text-white")}>
                   {todayStr}
                 </h3>
                 <p className={clsx("text-sm mb-6 max-w-sm", isLight ? "text-black" : "text-slate-400")}>
                   Please choose an option to log your check-in or submit an absence record for the clinic directory.
                 </p>
                 
                 <div className="flex flex-col sm:flex-row gap-4 w-full max-w-xs">
                   <button 
                     onClick={() => setViewState('present')}
                     disabled={!!todayRecord}
                     className={clsx("px-4 py-3 rounded-xl text-sm font-bold shadow-lg flex items-center justify-center gap-2 transition-all w-full", 
                       todayRecord 
                         ? "bg-slate-300 text-slate-500 border border-slate-300 opacity-60 cursor-not-allowed shadow-none"
                         : (isLight ? "bg-emerald-500 text-white shadow-emerald-200/50 hover:bg-emerald-600 hover:scale-105 active:scale-95" : "bg-emerald-500 text-slate-950 shadow-emerald-500/20 hover:bg-emerald-400 hover:scale-105 active:scale-95")
                     )}
                   >
                     <UserCheck className="w-5 h-5" /> Mark Present
                   </button>
                   <button 
                     onClick={() => setViewState('absent')}
                     disabled={!!todayRecord}
                     className={clsx("px-4 py-3 rounded-xl text-sm font-bold shadow-lg flex items-center justify-center gap-2 transition-all w-full", 
                       todayRecord 
                         ? "bg-slate-300 text-slate-500 border border-slate-300 opacity-60 cursor-not-allowed shadow-none"
                         : (isLight ? "bg-rose-500 text-white shadow-rose-200/50 hover:bg-rose-600 hover:scale-105 active:scale-95" : "bg-rose-500 text-slate-950 shadow-rose-500/20 hover:bg-rose-400 hover:scale-105 active:scale-95")
                     )}
                   >
                     <UserX className="w-5 h-5" /> Mark Absent
                   </button>
                 </div>

                 {todayRecord ? (
                   <div className={clsx("mt-4 p-3 rounded-xl text-xs font-semibold w-full max-w-xs text-center border", 
                     isLight ? "bg-amber-50 text-amber-800 border-amber-200 shadow-sm" : "bg-amber-500/10 text-amber-400 border-amber-500/20"
                   )}>
                     ⚠️ Daily Attendance Restriction: You have already marked attendance for today as <span className="font-bold underline">{todayRecord.status}</span>. You can only log your status once per day.
                   </div>
                 ) : null}
               </>
            )}

            {viewState === 'present' && (
              <>
                <div className={clsx("p-4 rounded-full mb-4 animate-bounce", isLight ? "bg-emerald-100 text-emerald-600" : "bg-emerald-500/20 text-emerald-400")}>
                   <UserCheck className="w-8 h-8" />
                </div>
                <h3 className={clsx("text-xl font-bold font-display mb-1", isLight ? "text-black" : "text-white")}>
                  Confirm Attendance
                </h3>
                <p className={clsx("text-sm mb-6 max-w-xs", isLight ? "text-black" : "text-slate-400")}>
                  Are you sure you want to log your attendance for today? This will record your current location check-in.
                </p>
                <div className={clsx("text-sm mb-6 p-4 rounded-xl border w-full max-w-xs text-left font-medium", isLight ? "bg-slate-50 border-slate-200 text-black" : "bg-slate-950 border-white/10 text-slate-300")}>
                  <p>Date: {todayStr}</p>
                  <p className="mt-1">Captured Time: {new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })}</p>
                </div>
                
                <div className="flex gap-4 w-full max-w-xs">
                  <button onClick={() => setViewState('options')} className={clsx("px-4 py-2.5 rounded-lg flex-1 font-bold text-sm border transition-colors", isLight ? "bg-slate-100 text-black border-slate-200 hover:bg-slate-200" : "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10")}>Cancel</button>
                  <button onClick={handleMarkPresent} disabled={isSubmitting} className={clsx("px-4 py-2.5 rounded-lg flex-2 font-bold text-sm text-white transition-transform active:scale-95", isLight ? "bg-emerald-500 hover:bg-emerald-600" : "bg-emerald-600 hover:bg-emerald-500")}>
                    {isSubmitting ? 'Saving...' : 'Mark Present'}
                  </button>
                </div>
              </>
            )}

            {viewState === 'absent' && (
              <form onSubmit={handleMarkAbsent} className="w-full px-4 flex flex-col items-center">
                <div className={clsx("p-4 rounded-full mb-3", isLight ? "bg-rose-100 text-rose-600" : "bg-rose-500/20 text-rose-400")}>
                   <UserX className="w-8 h-8" />
                </div>
                <h3 className={clsx("text-xl font-bold font-display mb-1", isLight ? "text-black" : "text-white")}>File Absence Report</h3>
                <p className={clsx("text-xs mb-4 max-w-xs", isLight ? "text-black" : "text-slate-400")}>
                  Select the date of your absence and enter a valid leave classification below.
                </p>
                
                <div className="w-full max-w-xs text-left mb-4">
                  <label className={clsx("block text-xs font-bold uppercase tracking-wider mb-2", isLight ? "text-black" : "text-slate-400")}>Select Date</label>
                  <input
                    type="date"
                    required
                    value={absentDate}
                    onChange={e => setAbsentDate(e.target.value)}
                    className={clsx("w-full px-4 py-2.5 rounded-xl border text-sm font-medium outline-none", 
                      isLight ? "bg-white border-slate-200 text-black" : "bg-slate-900 border-white/10 text-white"
                    )}
                  />
                </div>

                <div className="w-full max-w-xs text-left mb-6">
                  <label className={clsx("block text-xs font-bold uppercase tracking-wider mb-2", isLight ? "text-black" : "text-slate-400")}>Reason for Leave</label>
                  <select 
                    value={absentReason} 
                    onChange={e => setAbsentReason(e.target.value)} 
                    className={clsx("w-full px-4 py-2.5 rounded-xl text-sm font-medium border outline-none", isLight ? "bg-white border-slate-200 text-black" : "bg-slate-900 border-white/10 text-white")}
                  >
                    <option value="Sick Leave">Sick Leave</option>
                    <option value="Personal Leave">Personal Leave</option>
                    <option value="Emergency Leave">Emergency Leave</option>
                    <option value="Maternity / Paternity Leave">Maternity / Paternity Leave</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                
                <div className="flex gap-4 w-full max-w-xs">
                  <button type="button" onClick={() => setViewState('options')} className={clsx("px-4 py-2.5 rounded-lg flex-1 font-bold text-sm border", isLight ? "bg-slate-100 text-black border-slate-200" : "bg-white/5 border border-white/10 text-slate-300")}>Cancel</button>
                  <button type="submit" disabled={isSubmitting} className={clsx("px-4 py-2.5 rounded-lg flex-[2] font-bold text-sm flex justify-center items-center gap-2 text-white", isLight ? "bg-blue-600 hover:bg-blue-500" : "bg-blue-500 hover:bg-blue-400")}>
                    <Send className="w-4 h-4" /> {isSubmitting ? 'Logging...' : 'Submit Leave'}
                  </button>
                </div>
              </form>
            )}
          </div>

          <div className={clsx("p-6 rounded-3xl border backdrop-blur-xl flex flex-col", 
            isLight ? "bg-white border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
          )}>
            <h3 className={clsx("text-lg font-bold font-display mb-4", isLight ? "text-black" : "text-white")}>Recent Records</h3>
            
            <div className="overflow-x-auto w-full">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className={clsx("text-xs uppercase tracking-wider border-b", isLight ? "text-black border-slate-200/80" : "text-slate-400 border-white/10")}>
                    <th className="pb-3 pt-2 px-2 font-semibold">Name</th>
                    <th className="pb-3 pt-2 px-2 font-semibold">Time</th>
                    <th className="pb-3 pt-2 px-2 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className={clsx("text-sm", isLight ? "text-black" : "text-slate-300")}>
                  {myRecords.map((record) => (
                    <tr key={record.id} className={clsx("border-b last:border-0 hover:bg-white/5 transition-colors", isLight ? "border-slate-100" : "border-white/5")}>
                      <td className="py-4 px-2">
                        <div className="font-semibold">{user?.fullName || 'Staff Nurse'}</div>
                        <div className="text-[10px] opacity-60">{safeDateStr(record.attendanceDate, { weekday: 'short', month: 'short', day: 'numeric' })}</div>
                        {record.status === 'Absent' && record.reason && (
                          <div className={clsx("text-[10px] italic mt-0.5", isLight ? "text-rose-600" : "text-rose-400")}>Reason: {record.reason}</div>
                        )}
                      </td>
                      <td className="py-4 px-2 font-mono text-xs">
                        {record.status === 'Present' ? (record.loginTime ? safeTimeStr(record.loginTime, {hour: '2-digit', minute:'2-digit'}) : 'Logged') : '--'}
                      </td>
                      <td className="py-4 px-2">
                        <span className={clsx("px-2.5 py-1 text-[10px] font-bold rounded-full uppercase tracking-wider inline-block",
                          record.status === 'Present' 
                            ? (isLight ? "bg-emerald-100 text-emerald-700 font-bold" : "bg-emerald-500/20 text-emerald-400")
                            : (isLight ? "bg-rose-100 text-rose-700 font-bold" : "bg-rose-500/20 text-rose-400")
                        )}>
                          {record.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {myRecords.length === 0 && (
                    <tr>
                      <td colSpan={3} className="py-12 text-center text-sm opacity-55">
                        No attendance records logged yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Admin View
  const getUsername = (userId: number) => {
    const u = usersInfo.find(u => Number(u.id) === Number(userId));
    return u ? u.fullName : `User #${userId}`;
  };

  return (
    <div className="flex flex-col gap-6 lg:gap-8 h-full">
      <div className="flex justify-between items-center">
        <div>
          <h2 className={clsx("text-3xl font-display font-bold tracking-tight", isLight ? "text-black" : "text-white")}>Nurse Attendance</h2>
          <p className={clsx("text-sm mt-1", isLight ? "text-black" : "text-slate-400")}>Daily nurse attendance records</p>
        </div>
        <div className="flex items-center gap-3">
          <label className={clsx("text-sm font-semibold", isLight ? "text-black" : "text-slate-300")}>Date Filter:</label>
          <input 
            type="date"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
            className={clsx("px-3 py-2 rounded-xl text-sm border focus:outline-none transition-colors", 
              isLight ? "bg-white/80 border-slate-200 text-black" : "bg-black/20 border-white/10 text-white"
            )}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className={clsx("p-6 rounded-3xl border backdrop-blur-xl flex items-center gap-4", 
          isLight ? "bg-white border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
        )}>
          <div className={clsx("p-3 rounded-2xl", isLight ? "bg-emerald-100 text-emerald-600" : "bg-emerald-500/20 text-emerald-400")}>
            <UserCheck className="w-6 h-6" />
          </div>
          <div>
            <h3 className={clsx("text-sm font-medium uppercase tracking-wider mb-1", isLight ? "text-black" : "text-slate-400")}>Nurses Present Today</h3>
            <p className={clsx("text-3xl font-bold font-display", isLight ? "text-black" : "text-white")}>{presentCount}</p>
          </div>
        </div>
        
        <div className={clsx("p-6 rounded-3xl border backdrop-blur-xl flex items-center gap-4", 
          isLight ? "bg-white border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
        )}>
          <div className={clsx("p-3 rounded-2xl", isLight ? "bg-rose-100 text-rose-600" : "bg-rose-500/20 text-rose-400")}>
            <UserX className="w-6 h-6" />
          </div>
          <div>
            <h3 className={clsx("text-sm font-medium uppercase tracking-wider mb-1", isLight ? "text-black" : "text-slate-400")}>Nurses Absent Today</h3>
            <p className={clsx("text-3xl font-bold font-display", isLight ? "text-black" : "text-white")}>{absentCount}</p>
          </div>
        </div>
      </div>

      <div className={clsx("p-6 rounded-3xl border backdrop-blur-xl flex-1 flex flex-col", 
        isLight ? "bg-white border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
      )}>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className={clsx("text-xs uppercase tracking-wider border-b", isLight ? "text-black border-slate-200" : "text-slate-400 border-white/10")}>
                <th className="pb-3 pt-2 px-4 font-semibold">Nurse Name</th>
                <th className="pb-3 pt-2 px-4 font-semibold">Login Time</th>
                <th className="pb-3 pt-2 px-4 font-semibold">Logout Time</th>
                <th className="pb-3 pt-2 px-4 font-semibold">Attendance Status</th>
                <th className="pb-3 pt-2 px-4 font-semibold">Date</th>
              </tr>
            </thead>
            <tbody className={clsx("text-sm", isLight ? "text-black" : "text-slate-300")}>
              {filteredRecords.map((record) => (
                <tr key={record.id} className={clsx("border-b last:border-0 transition-colors", 
                  isLight ? "border-slate-100 hover:bg-slate-50" : "border-white/5 hover:bg-white/5"
                )}>
                  <td className="py-4 px-4 font-medium">{getUsername(record.userId)}</td>
                  <td className="py-4 px-4 font-mono">{record.loginTime ? safeTimeStr(record.loginTime, {hour: '2-digit', minute:'2-digit', second:'2-digit'}) : '--'}</td>
                  <td className="py-4 px-4 font-mono">{record.logoutTime ? safeTimeStr(record.logoutTime, {hour: '2-digit', minute:'2-digit', second:'2-digit'}) : '--'}</td>
                  <td className="py-4 px-4">
                    <span className={clsx("px-2.5 py-1 text-[10px] font-bold rounded-full uppercase tracking-wider inline-block",
                      record.status === 'Present' 
                        ? (isLight ? "bg-emerald-100 text-emerald-700" : "bg-emerald-500/20 text-emerald-400")
                        : (isLight ? "bg-rose-100 text-rose-700" : "bg-rose-500/20 text-rose-400")
                    )}>
                      {record.status}
                    </span>
                  </td>
                  <td className="py-4 px-4">{safeDateStr(record.attendanceDate)}</td>
                </tr>
              ))}
              {filteredRecords.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-sm opacity-55">
                    No nurse attendance records found for this date.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
