import React from 'react';
import { 
  Users, 
  DollarSign, 
  Package, 
  AlertTriangle, 
  Receipt, 
  HeartPulse,
  TrendingUp,
  ArrowUpRight,
  TrendingDown,
  ArrowDownRight
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, LineChart, Line, Legend
} from 'recharts';
import type { Theme, Role } from '../types';
import { clsx } from 'clsx';

const patientData = [
  { time: '08:00', today: 12, yesterday: 8 },
  { time: '10:00', today: 28, yesterday: 22 },
  { time: '12:00', today: 45, yesterday: 40 },
  { time: '14:00', today: 38, yesterday: 42 },
  { time: '16:00', today: 52, yesterday: 48 },
  { time: '18:00', today: 35, yesterday: 30 },
  { time: '20:00', today: 15, yesterday: 18 },
];

const revenueData = [
  { day: 'Mon', revenue: 14000 },
  { day: 'Tue', revenue: 22000 },
  { day: 'Wed', revenue: 18500 },
  { day: 'Thu', revenue: 26000 },
  { day: 'Fri', revenue: 24000 },
  { day: 'Sat', revenue: 32000 },
  { day: 'Sun', revenue: 28000 },
];

const medicineSalesData = [
  { name: 'Antibiotics', sales: 4000 },
  { name: 'Painkillers', sales: 3000 },
  { name: 'Vitamins', sales: 2000 },
  { name: 'Syrups', sales: 2780 },
  { name: 'Injections', sales: 1890 },
];

export function DashboardHome({ theme, role, user }: { theme: Theme; role: Role; user?: any }) {
  const isLight = theme === 'light';
  
  const StatCard = ({ title, value, icon, trend, up, subtitle, hideTrend }: any) => (
    <div className={clsx(
      "p-6 rounded-3xl border backdrop-blur-xl relative overflow-hidden group transition-all duration-300",
      isLight ? "bg-white/60 border-white/80 shadow-slate-200/50 hover:shadow-xl" : "bg-white/5 border-white/10 hover:bg-white/10"
    )}>
      {!isLight && <div className="absolute -top-10 -right-10 w-32 h-32 bg-cyan-500/10 blur-[40px] rounded-full group-hover:bg-cyan-500/20 transition-all"></div>}
      
      <div className="flex justify-between items-start mb-4">
        <div className={clsx("p-3 rounded-2xl", isLight ? "bg-cyan-100 text-cyan-700" : "bg-slate-800 border border-white/5 text-cyan-400")}>
          {icon}
        </div>
        {!hideTrend && trend && (
          <div className={clsx("flex items-center gap-1 text-sm font-medium px-2.5 py-1 rounded-full", 
            up ? (isLight ? "bg-emerald-100 text-emerald-700" : "bg-emerald-500/20 text-emerald-400") : 
                 (isLight ? "bg-rose-100 text-rose-700" : "bg-rose-500/20 text-rose-400")
          )}>
            {up ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
            {trend}
          </div>
        )}
      </div>
      
      <div>
        <h3 className={clsx("text-4xl font-bold font-display tracking-tight mb-1", isLight ? "text-slate-800" : "text-white")}>{value}</h3>
        <p className={clsx("text-sm font-medium uppercase tracking-wider", isLight ? "text-slate-500" : "text-slate-400")}>{title}</p>
        {!hideTrend && subtitle && <p className={clsx("text-xs mt-2", isLight ? "text-slate-400" : "text-slate-500")}>{subtitle}</p>}
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-6 lg:gap-8 h-full">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
        <StatCard title="Today's Patients" value="142" icon={<Users className="w-6 h-6" />} trend="+12%" up={true} subtitle="Compared to yesterday" hideTrend={role === 'nurse'} />
        <StatCard title="Today's Revenue" value="₹84,500" icon={<DollarSign className="w-6 h-6" />} trend="+8.4%" up={true} subtitle="Across all departments" hideTrend={role === 'nurse'} />
        <StatCard title="Available Stock" value="12,450" icon={<Package className="w-6 h-6" />} trend="-2.1%" up={false} subtitle="Total units in pharmacy" hideTrend={role === 'nurse'} />
        <StatCard title="Low Stock Alert" value="24" icon={<AlertTriangle className="w-6 h-6" />} trend="+4" up={false} subtitle="Items requiring reorder" hideTrend={role === 'nurse'} />
        <StatCard title="Bills Generated" value="386" icon={<Receipt className="w-6 h-6" />} trend="+14%" up={true} subtitle="Invoices issued today" hideTrend={role === 'nurse'} />
        {role !== 'nurse' && <StatCard title="Active Nurses" value="32" icon={<HeartPulse className="w-6 h-6" />} trend="100%" up={true} subtitle="Current shift attendance" />}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
        {role !== 'nurse' && (
          <div className={clsx("lg:col-span-2 p-6 rounded-3xl border backdrop-blur-xl", 
            isLight ? "bg-white/60 border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
          )}>
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className={clsx("text-lg font-bold font-display", isLight ? "text-slate-800" : "text-white")}>Patient Activity</h3>
                <p className={clsx("text-sm", isLight ? "text-slate-500" : "text-slate-400")}>Today vs Yesterday compare</p>
              </div>
              <select className={clsx("text-sm rounded-xl px-3 py-1.5 outline-none font-medium", 
                isLight ? "bg-white border-slate-200 text-slate-700" : "bg-slate-900 border-white/10 text-white"
              )}>
                <option>Today</option>
                <option>This Week</option>
              </select>
            </div>
            <div className="h-[300px] w-full min-w-0">
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={patientData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorToday" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorYesterday" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={isLight ? "#e2e8f0" : "#334155"} vertical={false} />
                  <XAxis dataKey="time" stroke={isLight ? "#64748b" : "#94a3b8"} fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke={isLight ? "#64748b" : "#94a3b8"} fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: isLight ? '#fff' : '#0f172a', borderRadius: '12px', border: isLight ? '1px solid #e2e8f0' : '1px solid #334155', color: isLight ? '#0f172a' : '#fff' }}
                    itemStyle={{ color: isLight ? '#0f172a' : '#fff' }}
                  />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                  <Area type="monotone" dataKey="today" name="Today" stroke="#0ea5e9" strokeWidth={3} fillOpacity={1} fill="url(#colorToday)" />
                  <Area type="monotone" dataKey="yesterday" name="Yesterday" stroke="#8b5cf6" strokeWidth={3} fillOpacity={1} fill="url(#colorYesterday)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {role !== 'nurse' && (
          <div className={clsx("p-6 rounded-3xl border backdrop-blur-xl flex flex-col", 
            isLight ? "bg-white/60 border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
          )}>
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className={clsx("text-lg font-bold font-display", isLight ? "text-slate-800" : "text-white")}>Weekly Revenue</h3>
                <p className={clsx("text-sm", isLight ? "text-slate-500" : "text-slate-400")}>Last 7 days performance</p>
              </div>
              <div className={clsx("p-2 rounded-xl", isLight ? "bg-emerald-100 text-emerald-600" : "bg-emerald-500/20 text-emerald-400")}>
                <ArrowUpRight className="w-5 h-5" />
              </div>
            </div>
            <div className="h-[250px] w-full min-w-0">
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={revenueData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isLight ? "#e2e8f0" : "#334155"} vertical={false} />
                  <XAxis dataKey="day" stroke={isLight ? "#64748b" : "#94a3b8"} fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke={isLight ? "#64748b" : "#94a3b8"} fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip 
                    cursor={{ fill: isLight ? '#f1f5f9' : '#1e293b' }}
                    contentStyle={{ backgroundColor: isLight ? '#fff' : '#0f172a', borderRadius: '12px', border: isLight ? '1px solid #e2e8f0' : '1px solid #334155', color: isLight ? '#0f172a' : '#fff' }}
                  />
                  <Bar dataKey="revenue" name="Revenue (₹)" fill="#0ea5e9" radius={[4, 4, 0, 0]} barSize={30} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
        <div className={clsx("p-6 rounded-3xl border backdrop-blur-xl flex flex-col", 
          isLight ? "bg-white/60 border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
        )}>
          <div className="mb-6">
            <h3 className={clsx("text-lg font-bold font-display", isLight ? "text-slate-800" : "text-white")}>Medicine Sales</h3>
            <p className={clsx("text-sm", isLight ? "text-slate-500" : "text-slate-400")}>Top categories by volume</p>
          </div>
          <div className="h-[250px] w-full min-w-0">
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={medicineSalesData} layout="vertical" margin={{ top: 0, right: 20, left: 30, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={isLight ? "#e2e8f0" : "#334155"} horizontal={false} />
                <XAxis type="number" stroke={isLight ? "#64748b" : "#94a3b8"} fontSize={12} tickLine={false} axisLine={false} />
                <YAxis dataKey="name" type="category" stroke={isLight ? "#64748b" : "#94a3b8"} fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: isLight ? '#fff' : '#0f172a', borderRadius: '12px', border: isLight ? '1px solid #e2e8f0' : '1px solid #334155' }}
                />
                <Line type="monotone" dataKey="sales" name="Sales Unit" stroke="#8b5cf6" strokeWidth={3} dot={{ r: 4, fill: '#8b5cf6', strokeWidth: 2, stroke: isLight ? '#fff' : '#0f172a' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className={clsx("lg:col-span-2 p-6 rounded-3xl border backdrop-blur-xl", 
          isLight ? "bg-white/60 border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
        )}>
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className={clsx("text-lg font-bold font-display", isLight ? "text-slate-800" : "text-white")}>Recent Appointments</h3>
              <p className={clsx("text-sm", isLight ? "text-slate-500" : "text-slate-400")}>Live patient queue status</p>
            </div>
            <button className={clsx("text-sm font-medium px-4 py-2 rounded-xl transition-colors", 
              isLight ? "bg-slate-100 text-slate-700 hover:bg-slate-200" : "bg-white/10 text-white hover:bg-white/20"
            )}>
              View All
            </button>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className={clsx("text-xs uppercase tracking-wider border-b", isLight ? "text-slate-500 border-slate-200" : "text-slate-400 border-white/10")}>
                  <th className="pb-3 pt-2 px-4 font-semibold">Patient Name</th>
                  <th className="pb-3 pt-2 px-4 font-semibold">Department</th>
                  <th className="pb-3 pt-2 px-4 font-semibold">Doctor</th>
                  <th className="pb-3 pt-2 px-4 font-semibold">Time</th>
                  <th className="pb-3 pt-2 px-4 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className={clsx("text-sm", isLight ? "text-slate-700" : "text-slate-300")}>
                {[
                  { name: "Rahul Sharma", dept: "Cardiology", doc: "Dr. A. Kumar", time: "10:30 AM", status: "In Progress" },
                  { name: "Priya Patel", dept: "Pediatrics", doc: "Dr. S. Menon", time: "10:45 AM", status: "Waiting" },
                  { name: "Amit Singh", dept: "Orthopedics", doc: "Dr. R. Desai", time: "11:00 AM", status: "Waiting" },
                  { name: "Neha Gupta", dept: "General", doc: "Dr. V. Nair", time: "09:15 AM", status: "Completed" }
                ].map((row, i) => (
                  <tr key={i} className={clsx("border-b last:border-0 transition-colors", isLight ? "border-slate-100 hover:bg-slate-50" : "border-white/5 hover:bg-white/5")}>
                    <td className="py-4 px-4 font-medium">{row.name}</td>
                    <td className="py-4 px-4">{row.dept}</td>
                    <td className="py-4 px-4">{row.doc}</td>
                    <td className="py-4 px-4">{row.time}</td>
                    <td className="py-4 px-4">
                      <span className={clsx("px-2.5 py-1 text-xs font-semibold rounded-full",
                        row.status === 'In Progress' ? (isLight ? "bg-blue-100 text-blue-700" : "bg-blue-500/20 text-blue-400") :
                        row.status === 'Waiting' ? (isLight ? "bg-amber-100 text-amber-700" : "bg-amber-500/20 text-amber-400") :
                        (isLight ? "bg-emerald-100 text-emerald-700" : "bg-emerald-500/20 text-emerald-400")
                      )}>
                        {row.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
