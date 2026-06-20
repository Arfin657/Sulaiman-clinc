import React from 'react';
import { clsx } from 'clsx';
import { Search, Calendar, UserCheck, UserX, Clock } from 'lucide-react';
import type { Theme, Role } from '../types';

const MOCK_ATTENDANCE = [
  { id: '1', name: 'Saranya Iyer', role: 'Head Nurse', date: '15 Jun 2026', login: '07:45 AM', logout: '04:15 PM', status: 'Present' },
  { id: '2', name: 'Divya G', role: 'Staff Nurse', date: '15 Jun 2026', login: '08:00 AM', logout: '05:00 PM', status: 'Present' },
  { id: '3', name: 'Anita Thomas', role: 'Junior Nurse', date: '15 Jun 2026', login: '--', logout: '--', status: 'Absent' },
  { id: '4', name: 'Sneha R', role: 'Staff Nurse', date: '15 Jun 2026', login: '02:00 PM', logout: '10:00 PM', status: 'Present' },
  { id: '5', name: 'Kavita N', role: 'Staff Nurse', date: '15 Jun 2026', login: '07:50 AM', logout: '04:00 PM', status: 'Present' },
];

export function AttendanceView({ theme, role }: { theme: Theme; role: Role }) {
  const isLight = theme === 'light';
  
  if (role === 'nurse') {
    return (
      <div className="flex flex-col gap-6 lg:gap-8 h-full">
        <div className="flex justify-between items-center">
          <div>
            <h2 className={clsx("text-3xl font-display font-bold tracking-tight", isLight ? "text-slate-800" : "text-white")}>My Attendance</h2>
            <p className={clsx("text-sm mt-1", isLight ? "text-slate-500" : "text-slate-400")}>Mark and track your daily attendance</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className={clsx("p-6 rounded-3xl border backdrop-blur-xl flex flex-col items-center justify-center text-center", 
            isLight ? "bg-white/60 border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
          )}>
            <div className={clsx("p-4 rounded-full mb-4", isLight ? "bg-cyan-100 text-cyan-600" : "bg-cyan-500/20 text-cyan-400")}>
              <Clock className="w-8 h-8" />
            </div>
            <h3 className={clsx("text-xl font-bold font-display mb-1", isLight ? "text-slate-800" : "text-white")}>
              {new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
            </h3>
            <p className={clsx("text-sm mb-6", isLight ? "text-slate-500" : "text-slate-400")}>
              {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
            
            <button className={clsx("px-8 py-3 rounded-xl text-sm font-bold shadow-lg flex items-center gap-2 transition-transform hover:scale-105 active:scale-95", 
              isLight ? "bg-emerald-500 text-white shadow-emerald-200/50" : "bg-emerald-500 text-slate-950 shadow-emerald-500/20"
            )}>
              <UserCheck className="w-5 h-5" /> Mark Present Today
            </button>
          </div>

          <div className={clsx("p-6 rounded-3xl border backdrop-blur-xl", 
            isLight ? "bg-white/60 border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
          )}>
            <h3 className={clsx("text-lg font-bold font-display mb-4", isLight ? "text-slate-800" : "text-white")}>This Week's Record</h3>
            <div className="space-y-3">
              {[
                { date: '15 Jun 2026', day: 'Monday', login: '07:45 AM', logout: '--', status: 'Present', current: true },
                { date: '14 Jun 2026', day: 'Sunday', login: '08:10 AM', logout: '04:05 PM', status: 'Present', current: false },
                { date: '13 Jun 2026', day: 'Saturday', login: '07:55 AM', logout: '04:15 PM', status: 'Present', current: false },
                { date: '12 Jun 2026', day: 'Friday', login: '--', logout: '--', status: 'Absent', current: false },
                { date: '11 Jun 2026', day: 'Thursday', login: '08:00 AM', logout: '04:00 PM', status: 'Present', current: false },
              ].map((record, i) => (
                <div key={i} className={clsx("p-3 rounded-xl flex items-center justify-between border",
                  record.current ? (isLight ? "bg-cyan-50 border-cyan-200" : "bg-cyan-500/10 border-cyan-500/20") :
                  (isLight ? "bg-white border-slate-100" : "bg-white/5 border-white/5")
                )}>
                  <div>
                    <div className={clsx("font-semibold text-sm", isLight ? "text-slate-800" : "text-white")}>{record.day}</div>
                    <div className={clsx("text-xs", isLight ? "text-slate-500" : "text-slate-400")}>{record.date}</div>
                  </div>
                  <div className="text-right">
                    <span className={clsx("px-2.5 py-1 text-[10px] font-bold rounded-full uppercase tracking-wider inline-block mb-1",
                      record.status === 'Present' 
                        ? (isLight ? "bg-emerald-100 text-emerald-700" : "bg-emerald-500/20 text-emerald-400")
                        : (isLight ? "bg-rose-100 text-rose-700" : "bg-rose-500/20 text-rose-400")
                    )}>{record.status}</span>
                    <div className={clsx("text-xs font-mono", isLight ? "text-slate-600" : "text-slate-400")}>
                      {record.login} - {record.logout}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 lg:gap-8 h-full">
      <div className="flex justify-between items-center">
        <div>
          <h2 className={clsx("text-3xl font-display font-bold tracking-tight", isLight ? "text-slate-800" : "text-white")}>Attendance</h2>
          <p className={clsx("text-sm mt-1", isLight ? "text-slate-500" : "text-slate-400")}>Daily staff attendance records</p>
        </div>
        
        <div className="flex gap-4">
          <div className={clsx("flex items-center gap-2 px-4 py-2.5 rounded-xl border backdrop-blur-md", 
            isLight ? "bg-white/60 border-slate-200" : "bg-slate-900/50 border-white/10"
          )}>
            <Calendar className={clsx("w-4 h-4", isLight ? "text-slate-400" : "text-slate-500")} />
            <input type="date" defaultValue="2026-06-15" className={clsx("bg-transparent text-sm focus:outline-none font-medium", 
              isLight ? "text-slate-800" : "text-white"
            )} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className={clsx("p-6 rounded-3xl border backdrop-blur-xl flex items-center gap-4", 
          isLight ? "bg-white/60 border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
        )}>
          <div className={clsx("p-3 rounded-2xl", isLight ? "bg-emerald-100 text-emerald-600" : "bg-emerald-500/20 text-emerald-400")}>
            <UserCheck className="w-6 h-6" />
          </div>
          <div>
            <h3 className={clsx("text-sm font-medium uppercase tracking-wider mb-1", isLight ? "text-slate-500" : "text-slate-400")}>Present Today</h3>
            <p className={clsx("text-3xl font-bold font-display", isLight ? "text-slate-800" : "text-white")}>32</p>
          </div>
        </div>
        
        <div className={clsx("p-6 rounded-3xl border backdrop-blur-xl flex items-center gap-4", 
          isLight ? "bg-white/60 border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
        )}>
          <div className={clsx("p-3 rounded-2xl", isLight ? "bg-rose-100 text-rose-600" : "bg-rose-500/20 text-rose-400")}>
            <UserX className="w-6 h-6" />
          </div>
          <div>
            <h3 className={clsx("text-sm font-medium uppercase tracking-wider mb-1", isLight ? "text-slate-500" : "text-slate-400")}>Absent Today</h3>
            <p className={clsx("text-3xl font-bold font-display", isLight ? "text-slate-800" : "text-white")}>3</p>
          </div>
        </div>

        <div className={clsx("p-6 rounded-3xl border backdrop-blur-xl flex items-center gap-4", 
          isLight ? "bg-white/60 border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
        )}>
          <div className={clsx("p-3 rounded-2xl", isLight ? "bg-amber-100 text-amber-600" : "bg-amber-500/20 text-amber-400")}>
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <h3 className={clsx("text-sm font-medium uppercase tracking-wider mb-1", isLight ? "text-slate-500" : "text-slate-400")}>Late Arrivals</h3>
            <p className={clsx("text-3xl font-bold font-display", isLight ? "text-slate-800" : "text-white")}>2</p>
          </div>
        </div>
      </div>

      <div className={clsx("p-6 rounded-3xl border backdrop-blur-xl flex-1 flex flex-col", 
        isLight ? "bg-white/60 border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
      )}>
        <div className="flex justify-between items-center mb-6">
          <div className={clsx("flex items-center gap-2 px-4 py-2.5 rounded-full border w-full max-w-sm",
            isLight ? "bg-white border-slate-200" : "bg-slate-900/50 border-white/10"
          )}>
            <Search className={clsx("w-4 h-4", isLight ? "text-slate-400" : "text-slate-500")} />
            <input type="text" placeholder="Search staff name..." className={clsx("bg-transparent text-sm w-full focus:outline-none", 
              isLight ? "text-slate-800 placeholder:text-slate-400" : "text-white placeholder:text-slate-500"
            )} />
          </div>
          
          <select className={clsx("text-sm rounded-xl px-4 py-2.5 outline-none font-medium border backdrop-blur-md", 
            isLight ? "bg-white/60 border-slate-200 text-slate-700" : "bg-slate-900/50 border-white/10 text-white"
          )}>
            <option value="all">All Status</option>
            <option value="present">Present</option>
            <option value="absent">Absent</option>
          </select>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className={clsx("text-xs uppercase tracking-wider border-b", isLight ? "text-slate-500 border-slate-200" : "text-slate-400 border-white/10")}>
                <th className="pb-3 pt-2 px-4 font-semibold">Staff Name</th>
                <th className="pb-3 pt-2 px-4 font-semibold">Role</th>
                <th className="pb-3 pt-2 px-4 font-semibold">Login Time</th>
                <th className="pb-3 pt-2 px-4 font-semibold">Logout Time</th>
                <th className="pb-3 pt-2 px-4 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className={clsx("text-sm", isLight ? "text-slate-700" : "text-slate-300")}>
              {MOCK_ATTENDANCE.map((record) => (
                <tr key={record.id} className={clsx("border-b last:border-0 transition-colors", 
                  isLight ? "border-slate-100 hover:bg-slate-50" : "border-white/5 hover:bg-white/5"
                )}>
                  <td className="py-4 px-4 font-medium">{record.name}</td>
                  <td className="py-4 px-4">{record.role}</td>
                  <td className="py-4 px-4 font-medium">{record.login}</td>
                  <td className="py-4 px-4">{record.logout}</td>
                  <td className="py-4 px-4">
                    <span className={clsx("px-2.5 py-1 text-xs font-bold rounded-full",
                      record.status === 'Present' 
                        ? (isLight ? "bg-emerald-100 text-emerald-700" : "bg-emerald-500/20 text-emerald-400")
                        : (isLight ? "bg-rose-100 text-rose-700" : "bg-rose-500/20 text-rose-400")
                    )}>
                      {record.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
