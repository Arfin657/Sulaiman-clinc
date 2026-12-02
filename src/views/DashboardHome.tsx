import React, { useState, useEffect, useMemo } from 'react';
import { Users, DollarSign, Receipt, AlertTriangle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Label } from 'recharts';
import type { Theme, Role } from '../types';
import { clsx } from 'clsx';
import { format, subDays, startOfDay } from 'date-fns';
import { useRealtimeUpdates } from '../hooks/useRealtimeUpdates';

export function DashboardHome({ theme, role, user }: { theme: Theme; role: Role; user?: any }) {
  const isLight = theme === 'white';
  
  const themeColors: Record<string, { bg: string, text: string, hex: string }> = {
    light: { bg: 'bg-sky-50 border border-sky-100', text: 'text-sky-700', hex: '#0284c7' },
    white: { bg: 'bg-slate-100', text: 'text-slate-700', hex: '#475569' },
    black: { bg: 'bg-white/20', text: 'text-white', hex: '#ffffff' },
    sky: { bg: 'bg-blue-500/20', text: 'text-blue-400', hex: '#3b82f6' },
    navy: { bg: 'bg-slate-800', text: 'text-slate-200', hex: '#94a3b8' }
  };

  const curColor = themeColors[theme] || themeColors.light;

  const [stats, setStats] = useState({
    todayPatients: 0,
    todayRevenue: 0,
    todayBills: 0,
    yesterdayRevenue: 0,
  });

  const [weeklyRevenue, setWeeklyRevenue] = useState<any[]>([]);
  const [medicines, setMedicines] = useState<any[]>([]);
  const [stockHistoryList, setStockHistoryList] = useState<any[]>([]);
  const [isMounted, setIsMounted] = useState(false);

  const safeDateStr = (dateVal: any) => {
    if (!dateVal) return '--';
    const d = new Date(dateVal);
    return isNaN(d.getTime()) ? '--' : d.toLocaleDateString([], { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  const safeTimeStr = (dateVal: any) => {
    if (!dateVal) return '--';
    const d = new Date(dateVal);
    return isNaN(d.getTime()) ? '--' : d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  };

  const fetchStockHistory = async () => {
    if (role === 'admin' || role === 'Admin') {
      try {
        const res = await fetch('/api/stock-history');
        if (res.ok) {
          const data = await res.json();
          const todayStr = new Date().toISOString().split('T')[0];
          const filtered = data.filter((h: any) => {
            if (!h.medicineName) return false;
            
            // Check if it's today
            const hDateStr = new Date(h.createdAt).toISOString().split('T')[0];
            if (hDateStr !== todayStr) return false;

            const nameLower = h.medicineName.toLowerCase();
            return !(
              nameLower.includes('fee') || 
              nameLower.includes('fees') || 
              nameLower.includes('consultation') || 
              nameLower.includes('charge') || 
              nameLower.includes('charges')
            );
          });
          setStockHistoryList(filtered); // show all today's updates
        }
      } catch (e) {
        // ignore
      }
    }
  };

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/billing');
      if (response.ok) {
        const bills = await response.json();
        
        const now = new Date();
        const startOfToday = startOfDay(now);
        const startOfYesterday = startOfDay(subDays(now, 1));
        
        let tPatients = 0;
        let tRevenue = 0;
        let tBills = 0;
        let yRevenue = 0;

        bills.forEach((b: any) => {
          const d = new Date(b.createdAt);
          if (d >= startOfToday) {
            tPatients++;
            tBills++;
            tRevenue += parseFloat(b.totalAmount);
          } else if (d >= startOfYesterday && d < startOfToday) {
            yRevenue += parseFloat(b.totalAmount);
          }
        });

        setStats({
          todayPatients: tPatients,
          todayRevenue: tRevenue,
          todayBills: tBills,
          yesterdayRevenue: yRevenue
        });

        // Compute past 7 days of revenue
        const last7DaysList = Array.from({ length: 7 }, (_, i) => {
          const d = subDays(now, 6 - i);
          return {
            dateStr: format(d, 'yyyy-MM-dd'),
            dayName: format(d, 'eee d'), // e.g. "Mon 24"
            revenue: 0,
          };
        });

        bills.forEach((b: any) => {
          const bDateStr = format(new Date(b.createdAt), 'yyyy-MM-dd');
          const match = last7DaysList.find(day => day.dateStr === bDateStr);
          if (match) {
            match.revenue += parseFloat(b.totalAmount || 0);
          }
        });

        setWeeklyRevenue(last7DaysList);
      }
    } catch (e: any) {
      if (e.message && e.message.includes('Failed to fetch')) return;
    }
  };

  const fetchMedicines = async () => {
    try {
      const res = await fetch('/api/medicines');
      if (res.ok) {
        const rawList = await res.json();
        // Normalize object mapping to support item.stock_quantity per user request instructions
        const normalized = (rawList || []).map((m: any) => ({
          ...m,
          stock_quantity: m.stock_quantity !== undefined ? m.stock_quantity : m.stockQuantity
        }));
        setMedicines(normalized);
      }
    } catch (e) {
      // ignore
    }
  };

  useEffect(() => {
    fetchStats();
    fetchMedicines();
    fetchStockHistory();
    setIsMounted(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useRealtimeUpdates(['bills', 'medicines', 'stockHistory'], () => {
    fetchStats();
    fetchMedicines();
    fetchStockHistory();
  });

  const lowStockMedicines = useMemo(() => medicines.filter(item => {
    const type = (item.medicineType || '').toLowerCase();
    const name = (item.medicineName || '').toLowerCase();
    const isFee = type === 'fees' || 
                  type.includes('fee') ||
                  name.includes('fee') || 
                  name.includes('fees') || 
                  name.includes('consultation') || 
                  name.includes('charge') || 
                  name.includes('charges');
    return !isFee && item.stockQuantity < 10;
  }), [medicines]);

  const StatCard = ({ title, value, icon, subtitle }: any) => (
    <div className={clsx(
      "p-6 rounded-3xl border backdrop-blur-xl relative overflow-hidden group transition-all duration-300",
      isLight ? "bg-white border-white/80 shadow-slate-200/50 hover:shadow-xl" : "bg-white/5 border-white/10 hover:bg-white/10"
    )}>
      {!isLight && <div className="absolute -top-10 -right-10 w-32 h-32 blur-[40px] rounded-full transition-all opacity-10 group-hover:opacity-20" style={{ backgroundColor: curColor.hex }}></div>}
      
      <div className="flex justify-between items-start mb-4">
        <div className={clsx("p-3 rounded-2xl border", isLight ? `${curColor.bg} ${curColor.text} border-transparent` : `bg-slate-800 border-white/5 ${curColor.text}`)}>
          {icon}
        </div>
      </div>
      
      <div>
        <h3 className={clsx("text-4xl font-bold font-display tracking-tight mb-1", isLight ? "text-black" : "text-white")}>{value}</h3>
        <p className={clsx("text-sm font-medium uppercase tracking-wider", isLight ? "text-black" : "text-slate-400")}>{title}</p>
        {subtitle && <p className={clsx("text-xs mt-2", isLight ? "text-slate-400" : "text-black")}>{subtitle}</p>}
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-6 lg:gap-8 h-full w-full max-w-7xl mx-auto">
      {/* 3 Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        <StatCard title="Today's Patients" value={stats.todayPatients.toString()} icon={<Users className="w-6 h-6 sm:w-7 sm:h-7" />} subtitle="Total patients registered today" />
        <StatCard title="Today's Revenue" value={`₹${stats.todayRevenue.toFixed(2)}`} icon={<DollarSign className="w-6 h-6 sm:w-7 sm:h-7" />} subtitle="Total earnings today" />
        <StatCard title="Total Bills Generated Today" value={stats.todayBills.toString()} icon={<Receipt className="w-6 h-6 sm:w-7 sm:h-7" />} subtitle="Invoices issued today" />
      </div>

      {/* Weekly Revenue Bar Chart */}
      <div className="grid grid-cols-1 gap-6 lg:gap-8">
        <div className={clsx("p-4 sm:p-6 rounded-3xl border backdrop-blur-xl w-full overflow-hidden", 
          isLight ? "bg-white border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
        )}>
          <div className="flex justify-between items-center mb-5 sm:mb-6">
            <div>
              <h3 className={clsx("text-base sm:text-lg font-bold font-display", isLight ? "text-black" : "text-white")}>Weekly Revenue Analytics</h3>
              <p className={clsx("text-xs sm:text-sm mt-0.5", isLight ? "text-black" : "text-slate-400")}>Detailed breakdown of total earnings for the past 7 days</p>
            </div>
          </div>
          <div className="h-[250px] sm:h-[380px] w-full min-w-0">
            {isMounted && (
              <ResponsiveContainer width="99%" height="100%" minWidth={0} minHeight={0}>
                <BarChart data={weeklyRevenue} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                  <defs>
                    <linearGradient id="colorWeeklyRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={curColor.hex} stopOpacity={0.8}/>
                      <stop offset="95%" stopColor={curColor.hex} stopOpacity={0.25}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={isLight ? "#e2e8f0" : "#334155"} vertical={false} opacity={0.6} />
                  <XAxis dataKey="dayName" stroke={isLight ? "#000000" : "#94a3b8"} fontSize={10} tickLine={false} axisLine={false} dy={10} />
                  <YAxis stroke={isLight ? "#000000" : "#94a3b8"} fontSize={10} tickLine={false} axisLine={false} tickFormatter={(val) => `₹${val}`} dx={-10} width={60} />
                  <Tooltip 
                    cursor={{ fill: isLight ? '#f8fafc' : '#1e293b', opacity: 0.4 }}
                    contentStyle={{ backgroundColor: isLight ? '#ffffff' : '#0f172a', borderRadius: '16px', border: isLight ? '1px solid #e2e8f0' : '1px solid #334155', color: isLight ? '#000000' : '#ffffff', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)', fontSize: '12px', padding: '10px 14px' }}
                    formatter={(value: number) => [`₹${value.toFixed(2)}`, "Revenue"]}
                  />
                  <Bar dataKey="revenue" name="Revenue" fill="url(#colorWeeklyRevenue)" radius={[10, 10, 0, 0]} maxBarSize={55} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Low Stock Medicines Section */}
      {lowStockMedicines.length > 0 && role !== 'doctor' && role !== 'Doctor' && (
        <div className={clsx(
          "p-5 sm:p-6 rounded-3xl border backdrop-blur-xl relative overflow-hidden transition-all duration-300 animate-in fade-in slide-in-from-top-4",
          isLight ? "bg-rose-50 border-rose-200/80 shadow-rose-100" : "bg-rose-950/20 border-rose-500/20"
        )}>
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 mb-5">
            <div className="p-3 rounded-xl bg-rose-500/10 text-rose-500 self-start sm:self-center">
              <AlertTriangle className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div>
              <h3 className={clsx("text-lg sm:text-xl font-bold font-display", isLight ? "text-rose-900" : "text-rose-400")}>Low Stock Medicines</h3>
              <p className={clsx("text-xs sm:text-sm mt-0.5", isLight ? "text-rose-700/70" : "text-rose-400/60")}>The following pharmacy listings have critically low inventory (under 10 units)</p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {lowStockMedicines.map((item) => (
              <div 
                key={item.id} 
                className={clsx(
                  "p-3 sm:p-4 rounded-xl border flex justify-between items-center transition-all hover:shadow-md",
                  isLight ? "bg-white border-rose-100/50 hover:border-rose-300 shadow-sm" : "bg-slate-900/40 border-rose-500/10 hover:border-rose-500/30"
                )}
              >
                <span className={clsx("font-bold text-sm sm:text-base truncate mr-3", isLight ? "text-black" : "text-white")}>{item.medicineName}</span>
                <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                  <span className="opacity-20 font-light text-slate-500 hidden sm:inline">|</span>
                  <span className="text-xs sm:text-sm font-mono font-bold text-rose-600 bg-rose-500/15 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg whitespace-nowrap border border-rose-500/20">
                    {item.stockQuantity} left
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Admin Stock History Section */}
      {(role === 'admin' || role === 'Admin') && (
        <div className={clsx("p-5 sm:p-6 rounded-3xl border backdrop-blur-xl w-full overflow-hidden", 
          isLight ? "bg-white border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
        )}>
          <div className="mb-5">
            <h3 className={clsx("text-lg sm:text-xl font-bold font-display", isLight ? "text-black" : "text-white")}>Medicine Stock History</h3>
            <p className={clsx("text-xs sm:text-sm mt-0.5", isLight ? "text-black" : "text-slate-400")}>Log of all inventory updates, stock additions, modifications, and nurse activities</p>
          </div>
          
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className={clsx("text-xs uppercase tracking-wider border-b whitespace-nowrap", isLight ? "text-black border-slate-200" : "text-slate-400 border-white/10")}>
                  <th className="pb-3 pt-2 px-4 font-semibold">Medicine Name</th>
                  <th className="pb-3 pt-2 px-4 font-semibold">Updated Field</th>
                  <th className="pb-3 pt-2 px-4 font-semibold">Old Value</th>
                  <th className="pb-3 pt-2 px-4 font-semibold">New Value</th>
                  <th className="pb-3 pt-2 px-4 font-semibold">Old Pharmacy Stock</th>
                  <th className="pb-3 pt-2 px-4 font-semibold">New Pharmacy Stock</th>
                  <th className="pb-3 pt-2 px-4 font-semibold">Old Godown Stock</th>
                  <th className="pb-3 pt-2 px-4 font-semibold">New Godown Stock</th>
                  <th className="pb-3 pt-2 px-4 font-semibold">Old Total Stock</th>
                  <th className="pb-3 pt-2 px-4 font-semibold">New Total Stock</th>
                  <th className="pb-3 pt-2 px-4 font-semibold">Updated By</th>
                  <th className="pb-3 pt-2 px-4 font-semibold">Role</th>
                  <th className="pb-3 pt-2 px-4 font-semibold">Date</th>
                  <th className="pb-3 pt-2 px-4 font-semibold">Time</th>
                </tr>
              </thead>
              <tbody className={clsx("text-sm", isLight ? "text-black" : "text-slate-300")}>
                {stockHistoryList.map((record) => (
                  <tr key={record.id} className={clsx("border-b last:border-0 transition-colors whitespace-nowrap", 
                    isLight ? "border-slate-100 hover:bg-slate-50" : "border-white/5 hover:bg-white/5"
                  )}>
                    <td className="py-4 px-4 font-semibold">{record.medicineName}</td>
                    <td className="py-4 px-4 text-cyan-500 font-semibold">{record.updatedField || record.action || 'Edit'}</td>
                    <td className="py-4 px-4 text-orange-500 font-mono font-medium">{record.previousValue || '--'}</td>
                    <td className="py-4 px-4 text-emerald-500 font-mono font-bold">{record.newValue || '--'}</td>
                    <td className="py-4 px-4 font-mono">{record.oldPharmacyStock !== null ? record.oldPharmacyStock : '--'}</td>
                    <td className="py-4 px-4 font-mono">{record.newPharmacyStock !== null ? record.newPharmacyStock : '--'}</td>
                    <td className="py-4 px-4 font-mono">{record.oldGodownStock !== null ? record.oldGodownStock : '--'}</td>
                    <td className="py-4 px-4 font-mono">{record.newGodownStock !== null ? record.newGodownStock : '--'}</td>
                    <td className="py-4 px-4 font-mono">{record.oldTotalStock !== null ? record.oldTotalStock : '--'}</td>
                    <td className="py-4 px-4 font-mono">{record.newTotalStock !== null ? record.newTotalStock : '--'}</td>
                    <td className="py-4 px-4">{record.userName}</td>
                    <td className="py-4 px-4">
                      <span className={clsx("px-2 py-0.5 text-[10px] font-bold rounded-md uppercase tracking-wider",
                        record.userRole === 'Nurse' ? "bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300" :
                        record.userRole === 'Doctor' ? "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300" :
                        "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300"
                      )}>
                        {record.userRole}
                      </span>
                    </td>
                    <td className="py-4 px-4">{safeDateStr(record.createdAt)}</td>
                    <td className="py-4 px-4 font-mono text-xs">{safeTimeStr(record.createdAt)}</td>
                  </tr>
                ))}
                {stockHistoryList.length === 0 && (
                  <tr>
                    <td colSpan={14} className="py-12 text-center text-sm opacity-55">
                      No stock history records found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
