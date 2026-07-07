import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Users, DollarSign, Receipt, Activity, AlertTriangle, Bell, Clock } from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Label, Cell 
} from 'recharts';
import { clsx } from 'clsx';
import { useRealtimeUpdates } from '../../hooks/useRealtimeUpdates';

export function AdminDashboard({ themeName }: { themeName: string }) {
  const isLight = themeName === 'white';
  
  const themeColors: Record<string, { bg: string, text: string, hex: string }> = {
    light: { bg: 'bg-sky-50 border border-sky-100', text: 'text-sky-700', hex: '#0284c7' },
    white: { bg: 'bg-slate-100', text: 'text-slate-700', hex: '#475569' },
    black: { bg: 'bg-white/20', text: 'text-white', hex: '#ffffff' },
    sky: { bg: 'bg-blue-500/20', text: 'text-blue-400', hex: '#3b82f6' },
    navy: { bg: 'bg-slate-800', text: 'text-slate-200', hex: '#94a3b8' }
  };

  const curColor = themeColors[themeName] || themeColors.light;

  const [stats, setStats] = useState({
    todayPatients: 0,
    todayRevenue: 0,
    todayBills: 0,
    yesterdayRevenue: 0,
    availableStock: 0
  });

  const [weeklyRevenue, setWeeklyRevenue] = useState<any[]>([]);
  const [medicines, setMedicines] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [isMounted, setIsMounted] = useState(false);

  const getMondayOfCurrentWeek = () => {
    const d = new Date();
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    const mon = new Date(d.setDate(diff));
    mon.setHours(0, 0, 0, 0);
    return mon;
  };

  const isNotificationForToday = (createdAt: string) => {
    const d = new Date(createdAt);
    const today = new Date();
    return d.getDate() === today.getDate() &&
           d.getMonth() === today.getMonth() &&
           d.getFullYear() === today.getFullYear();
  };

  const fetchDashboardData = async () => {
    try {
      // 1. Fetch medicines
      const medRes = await fetch('/api/medicines');
      let medList: any[] = [];
      if (medRes.ok) {
        const rawList = await medRes.json();
        medList = (rawList || []).map((m: any) => ({
          ...m,
          stock_quantity: m.stock_quantity !== undefined ? m.stock_quantity : m.stockQuantity
        }));
        setMedicines(medList);
      }

      // 2. Fetch bills
      const billRes = await fetch('/api/billing');
      if (billRes.ok) {
        const bills = await billRes.json();
        
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayEnd = new Date(today);

        let tPatients = 0;
        let tRevenue = 0;
        let tBills = 0;
        let yRevenue = 0;

        bills.forEach((b: any) => {
          const d = new Date(b.createdAt);
          if (d >= today) {
            tPatients++;
            tBills++;
            tRevenue += parseFloat(b.totalAmount || 0);
          } else if (d >= yesterday && d < yesterdayEnd) {
            yRevenue += parseFloat(b.totalAmount || 0);
          }
        });

        let stockSum = 0;
        medList.forEach(m => {
          stockSum += (m.stock_quantity || 0);
        });

        setStats({
          todayPatients: tPatients,
          todayRevenue: tRevenue,
          todayBills: tBills,
          yesterdayRevenue: yRevenue,
          availableStock: stockSum
        });

        // Compute current week's Monday to Sunday revenue
        const monday = getMondayOfCurrentWeek();
        const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
        const weeklyData = daysOfWeek.map((dayName, idx) => {
          const d = new Date(monday);
          d.setDate(monday.getDate() + idx);
          return {
            dayName: dayName.substring(0, 3), // "Mon", "Tue" etc
            fullName: dayName,
            dateStr: d.toDateString(),
            revenue: 0,
          };
        });

        bills.forEach((b: any) => {
          const bDateStr = new Date(b.createdAt).toDateString();
          const match = weeklyData.find(day => day.dateStr === bDateStr);
          if (match) {
            match.revenue += parseFloat(b.totalAmount || 0);
          }
        });

        setWeeklyRevenue(weeklyData);
      }

      // 3. Fetch notifications
      const notifRes = await fetch('/api/notifications');
      if (notifRes.ok) {
        const notifs = await notifRes.json();
        const todayNotifs = (notifs || []).filter((n: any) => {
          return isNotificationForToday(n.createdAt) && 
                 ['bill_generated', 'low_stock', 'attendance'].includes(n.type);
        });
        setNotifications(todayNotifs);
      }
    } catch (e) {
      // ignore
    }
  };

  useEffect(() => {
    fetchDashboardData();
    setIsMounted(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useRealtimeUpdates(['bills', 'medicines', 'notifications', 'attendance'], () => {
    fetchDashboardData();
  });

  const lowStockMedicines = useMemo(() => medicines.filter(item => item.stock_quantity < 10), [medicines]);

  // Chart 1: Today vs Yesterday Revenue
  const todayVsYesterdayData = [
    { name: 'Yesterday', revenue: stats.yesterdayRevenue, color: '#94a3b8' },
    { name: 'Today', revenue: stats.todayRevenue, color: curColor.hex }
  ];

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
        <StatCard 
          title="Today's Patients" 
          value={stats.todayPatients.toString()} 
          icon={<Users className="w-6 h-6 sm:w-7 sm:h-7" />} 
          subtitle="Registered today" 
        />
        <StatCard 
          title="Today's Revenue" 
          value={`₹${stats.todayRevenue.toFixed(2)}`} 
          icon={<DollarSign className="w-6 h-6 sm:w-7 sm:h-7" />} 
          subtitle="Earnings today" 
        />
        <StatCard 
          title="Today's Bills Generated" 
          value={stats.todayBills.toString()} 
          icon={<Receipt className="w-6 h-6 sm:w-7 sm:h-7" />} 
          subtitle="Invoices generated today" 
        />
      </div>

      {/* Two Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
        
        {/* Chart 1: Today vs Yesterday Revenue */}
        <div className={clsx("p-4 sm:p-6 rounded-3xl border backdrop-blur-xl w-full overflow-hidden", 
          isLight ? "bg-white border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
        )}>
          <div className="mb-5 sm:mb-6">
            <h3 className={clsx("text-base sm:text-lg font-bold font-display", isLight ? "text-black" : "text-white")}>Today vs Yesterday Revenue</h3>
            <p className={clsx("text-xs sm:text-sm mt-0.5", isLight ? "text-black" : "text-slate-400")}>Comparison of recent income metrics</p>
          </div>
          <div className="h-[250px] sm:h-[300px] w-full min-w-0">
            {isMounted && (
              <ResponsiveContainer width="99%" height="100%" minWidth={0} minHeight={0}>
                <BarChart data={todayVsYesterdayData} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isLight ? "#e2e8f0" : "#334155"} vertical={false} opacity={0.6} />
                  <XAxis dataKey="name" stroke={isLight ? "#000000" : "#94a3b8"} fontSize={11} tickLine={false} axisLine={false} dy={10} />
                  <YAxis stroke={isLight ? "#000000" : "#94a3b8"} fontSize={11} tickLine={false} axisLine={false} tickFormatter={(val) => `₹${val}`} dx={-10} width={60} />
                  <Tooltip 
                    cursor={{ fill: isLight ? '#f8fafc' : '#1e293b', opacity: 0.4 }}
                    contentStyle={{ backgroundColor: isLight ? '#ffffff' : '#0f172a', borderRadius: '16px', border: isLight ? '1px solid #e2e8f0' : '1px solid #334155', color: isLight ? '#000000' : '#ffffff', fontSize: '12px', padding: '10px 14px' }}
                    formatter={(value: number) => [`₹${value.toFixed(2)}`, "Revenue"]}
                  />
                  <Bar dataKey="revenue" radius={[10, 10, 0, 0]} maxBarSize={60}>
                    {todayVsYesterdayData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Chart 2: Weekly Revenue Chart (Monday to Sunday) */}
        <div className={clsx("p-4 sm:p-6 rounded-3xl border backdrop-blur-xl w-full overflow-hidden", 
          isLight ? "bg-white border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
        )}>
          <div className="mb-5 sm:mb-6">
            <h3 className={clsx("text-base sm:text-lg font-bold font-display", isLight ? "text-black" : "text-white")}>Weekly Revenue Chart</h3>
            <p className={clsx("text-xs sm:text-sm mt-0.5", isLight ? "text-black" : "text-slate-400")}>Total earnings grouped from Monday to Sunday of current week</p>
          </div>
          <div className="h-[250px] sm:h-[300px] w-full min-w-0">
            {isMounted && (
              <ResponsiveContainer width="99%" height="100%" minWidth={0} minHeight={0}>
                <BarChart data={weeklyRevenue} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                  <defs>
                    <linearGradient id="adminColorWeeklyRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={curColor.hex} stopOpacity={0.8}/>
                      <stop offset="95%" stopColor={curColor.hex} stopOpacity={0.25}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={isLight ? "#e2e8f0" : "#334155"} vertical={false} opacity={0.6} />
                  <XAxis dataKey="dayName" stroke={isLight ? "#000000" : "#94a3b8"} fontSize={11} tickLine={false} axisLine={false} dy={10} />
                  <YAxis stroke={isLight ? "#000000" : "#94a3b8"} fontSize={11} tickLine={false} axisLine={false} tickFormatter={(val) => `₹${val}`} dx={-10} width={60} />
                  <Tooltip 
                    cursor={{ fill: isLight ? '#f8fafc' : '#1e293b', opacity: 0.4 }}
                    contentStyle={{ backgroundColor: isLight ? '#ffffff' : '#0f172a', borderRadius: '16px', border: isLight ? '1px solid #e2e8f0' : '1px solid #334155', color: isLight ? '#000000' : '#ffffff', fontSize: '12px', padding: '10px 14px' }}
                    formatter={(value: number) => [`₹${value.toFixed(2)}`, "Revenue"]}
                  />
                  <Bar dataKey="revenue" fill="url(#adminColorWeeklyRevenue)" radius={[10, 10, 0, 0]} maxBarSize={40} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
