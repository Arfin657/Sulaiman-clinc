import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { clsx } from 'clsx';
import { ShieldAlert, Database, LogIn, FileEdit, Trash2, ShieldCheck, Activity, User } from 'lucide-react';
import type { Theme } from '../types';
import { useRealtimeUpdates } from '../hooks/useRealtimeUpdates';

interface DbLog {
  id: number;
  userId: number | null;
  role: string | null;
  activity: string;
  ipAddress: string;
  deviceInfo: string;
  createdAt: string;
}

export function ActivityLogsView({ theme }: { theme: Theme }) {
  const isLight = theme === 'white';
  const [logs, setLogs] = useState<DbLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterModule, setFilterModule] = useState('all');

  async function fetchLogs() {
    try {
      const res = await fetch('/api/activity-logs');
      if (res.ok) {
        const data = await res.json();
        setLogs(data);
      }
    } catch (err) {
      
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchLogs();
  }, []);

  useRealtimeUpdates(['activity_logs'], () => {
    fetchLogs();
  });

  const getLogIconAndStyle = useCallback((activity: string) => {
    const act = (activity || '').toLowerCase();
    if (act.includes('login success') || act.includes('logged in')) {
      return {
        icon: <LogIn className="w-4 h-4" />,
        style: isLight ? "bg-cyan-100 text-cyan-600" : "bg-cyan-500/20 text-cyan-400",
        module: "Authentication"
      };
    }
    if (act.includes('fail') || act.includes('unauthorized') || act.includes('mismatch')) {
      return {
        icon: <ShieldAlert className="w-4 h-4" />,
        style: isLight ? "bg-rose-100 text-rose-600" : "bg-rose-500/20 text-rose-400",
        module: "Security"
      };
    }
    if (act.includes('password') || act.includes('reset')) {
      return {
        icon: <ShieldCheck className="w-4 h-4" />,
        style: isLight ? "bg-amber-100 text-amber-600" : "bg-amber-500/20 text-indigo-400",
        module: "Security"
      };
    }
    if (act.includes('profile') || act.includes('update')) {
      return {
        icon: <FileEdit className="w-4 h-4" />,
        style: isLight ? "bg-emerald-100 text-emerald-600" : "bg-emerald-500/20 text-emerald-400",
        module: "Settings"
      };
    }
    return {
      icon: <Database className="w-4 h-4" />,
      style: isLight ? "bg-blue-100 text-blue-600" : "bg-blue-500/20 text-blue-400",
      module: "System"
    };
  }, [isLight]);

  const getRelativeTime = (isoString: string) => {
    try {
      const ms = Date.now() - new Date(isoString).getTime();
      const mins = Math.floor(ms / 60000);
      if (mins < 1) return 'Just now';
      if (mins < 60) return `${mins}m ago`;
      const hrs = Math.floor(mins / 60);
      if (hrs < 24) return `${hrs}h ago`;
      return new Date(isoString).toLocaleDateString(undefined, {month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true});
    } catch {
      return 'Recent';
    }
  };

  const filteredLogs = useMemo(() => logs.filter(log => {
    if (filterModule === 'all') return true;
    const info = getLogIconAndStyle(log.activity);
    return info.module.toLowerCase() === filterModule.toLowerCase();
  }), [logs, filterModule, getLogIconAndStyle]);

  return (
    <div className="flex flex-col gap-6 lg:gap-8 h-full">
      <div className="flex justify-between items-center">
        <div>
          <h2 className={clsx("text-3xl font-display font-bold tracking-tight", isLight ? "text-black" : "text-white")}>Activity Logs</h2>
          <p className={clsx("text-sm mt-1", isLight ? "text-black" : "text-slate-400")}>Database audit trail and system security events</p>
        </div>
        
        <div className="flex gap-2">
          <select 
            value={filterModule}
            onChange={(e) => setFilterModule(e.target.value)}
            className={clsx("text-sm rounded-xl px-4 py-2.5 outline-none font-medium border backdrop-blur-md cursor-pointer", 
              isLight ? "bg-white border-slate-200 text-black" : "bg-slate-900/50 border-white/10 text-white"
            )}
          >
            <option value="all">All Modules</option>
            <option value="security">Security</option>
            <option value="authentication">Authentication</option>
            <option value="settings">Settings</option>
            <option value="system">System</option>
          </select>
        </div>
      </div>

      <div className={clsx("p-6 rounded-3xl border backdrop-blur-xl flex-1 flex flex-col min-h-[400px]", 
        isLight ? "bg-white border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
      )}>
        <div className="flex items-center gap-3 mb-6">
          <Activity className={clsx("w-6 h-6", isLight ? "text-cyan-600" : "text-cyan-400")} />
          <h3 className={clsx("text-lg font-bold font-display", isLight ? "text-black" : "text-white")}>Recent System Activity</h3>
        </div>

        {loading ? (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
            <span className="w-10 h-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin mb-4" />
            <p className="text-xs font-mono">Loading telemetry audit logs...</p>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400 text-center p-8">
            <User className="w-12 h-12 text-slate-600 mb-3" />
            <p className="text-sm font-semibold"></p>
            <p className="text-xs text-slate-500 mt-1">Actions performed by authenticated clinic users will populate here.</p>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto pr-2 sidebar-scroll space-y-4 max-h-[60vh]">
            {filteredLogs.map((log) => {
              const info = getLogIconAndStyle(log.activity);
              return (
                <div key={log.id} className={clsx("p-4 rounded-2xl border transition-colors flex items-start gap-4",
                  isLight ? "bg-white/80 border-slate-200 hover:bg-slate-50" : "bg-slate-900/30 border-white/5 hover:bg-white/5"
                )}>
                  <div className={clsx("p-3 rounded-xl shrink-0 mt-1", info.style)}>
                    {info.icon}
                  </div>
                  
                  <div className="flex-1">
                    <div className="flex justify-between items-start mb-1">
                      <h4 className={clsx("font-bold text-sm", isLight ? "text-black" : "text-white")}>{log.activity}</h4>
                      <span className={clsx("text-[10px] font-bold uppercase tracking-widest shrink-0 ml-4 text-slate-500")}>
                        {getRelativeTime(log.createdAt)}
                      </span>
                    </div>
                    
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-xs font-medium text-slate-400">
                      <span>
                        Role: <span className={isLight ? "text-black font-bold" : "text-slate-200 font-bold"}>{log.role || "Guest"}</span>
                      </span>
                      <span className="w-1 h-1 bg-slate-700 rounded-full"></span>
                      <span>
                        IP: <span className={isLight ? "text-black" : "text-slate-200"}>{log.ipAddress}</span>
                      </span>
                      <span className="w-1 h-1 bg-slate-700 rounded-full"></span>
                      <span>
                        Device: <span className="text-slate-500 font-mono text-[10px]">{log.deviceInfo.split(') ')[0]?.slice(0, 30) || log.deviceInfo}</span>
                      </span>
                      <span className="w-1 h-1 bg-slate-700 rounded-full"></span>
                      <span className={clsx("text-[10px] font-bold uppercase tracking-widest", isLight ? "text-cyan-600" : "text-cyan-400")}>
                        Mod: {info.module}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
