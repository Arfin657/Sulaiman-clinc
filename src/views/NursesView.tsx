import React, { useState } from 'react';
import { Search, Plus, UserCircle2, MapPin, Phone, Trash2, Edit, CalendarDays } from 'lucide-react';
import { clsx } from 'clsx';
import type { Theme } from '../types';

const MOCK_NURSES = [
  { id: '1', name: 'Saranya Iyer', age: 28, phone: '+91 98765 43210', place: 'Kochi, Kerala', status: 'Active', shift: 'Morning', image: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?q=80&w=2070&auto=format&fit=crop' },
  { id: '2', name: 'Divya G', age: 34, phone: '+91 87654 32109', place: 'Coimbatore, TN', status: 'Active', shift: 'Night', image: 'https://images.unsplash.com/photo-1594824436951-7f12bc41433f?q=80&w=2070&auto=format&fit=crop' },
  { id: '3', name: 'Anita Thomas', age: 26, phone: '+91 76543 21098', place: 'Bangalore, KA', status: 'On Leave', shift: '-', image: 'https://images.unsplash.com/photo-1614608682850-e0d6ed316d47?q=80&w=2076&auto=format&fit=crop' },
  { id: '4', name: 'Sneha R', age: 31, phone: '+91 65432 10987', place: 'Chennai, TN', status: 'Active', shift: 'Evening', image: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=1976&auto=format&fit=crop' },
  { id: '5', name: 'Kavita N', age: 29, phone: '+91 54321 09876', place: 'Hyderabad, TS', status: 'Active', shift: 'Morning', image: 'https://images.unsplash.com/photo-1580281657527-47f249e8f4df?q=80&w=2070&auto=format&fit=crop' }
];

export function NursesView({ theme }: { theme: Theme }) {
  const isLight = theme === 'light';
  
  return (
    <div className="flex flex-col gap-6 lg:gap-8 h-full">
      <div className="flex justify-between items-center">
        <div>
          <h2 className={clsx("text-3xl font-display font-bold tracking-tight", isLight ? "text-slate-800" : "text-white")}>Nurse Directory</h2>
          <p className={clsx("text-sm mt-1", isLight ? "text-slate-500" : "text-slate-400")}>Manage nursing staff profiles</p>
        </div>
        
        <button className={clsx("px-4 py-2.5 rounded-xl text-sm font-bold shadow-lg flex items-center gap-2 transition-transform hover:scale-105 active:scale-95", 
          isLight ? "bg-cyan-500 text-white shadow-cyan-200/50" : "bg-cyan-500 text-slate-950 shadow-cyan-500/20"
        )}>
          <Plus className="w-4 h-4" /> Add Nurse
        </button>
      </div>

      <div className={clsx("flex justify-between items-center mb-2 px-1", isLight ? "text-slate-800" : "text-white")}>
        <div className={clsx("flex items-center gap-2 px-4 py-2.5 rounded-full border w-full max-w-sm backdrop-blur-md",
          isLight ? "bg-white/60 border-slate-200" : "bg-slate-900/50 border-white/10"
        )}>
          <Search className={clsx("w-4 h-4", isLight ? "text-slate-400" : "text-slate-500")} />
          <input type="text" placeholder="Search nurses..." className={clsx("bg-transparent text-sm w-full focus:outline-none", 
            isLight ? "text-slate-800 placeholder:text-slate-400" : "text-white placeholder:text-slate-500"
          )} />
        </div>
        
        <div className="flex gap-2">
          <select className={clsx("text-sm rounded-xl px-4 py-2.5 outline-none font-medium border backdrop-blur-md", 
            isLight ? "bg-white/60 border-slate-200 text-slate-700" : "bg-slate-900/50 border-white/10 text-white"
          )}>
            <option value="all">All Shifts</option>
            <option value="morning">Morning</option>
            <option value="evening">Evening</option>
            <option value="night">Night</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {MOCK_NURSES.map((nurse) => (
          <div key={nurse.id} className={clsx("p-6 rounded-[2rem] border backdrop-blur-xl group overflow-hidden relative transition-all duration-300", 
            isLight ? "bg-white/60 border-white/80 shadow-slate-200/50 hover:shadow-xl" : "bg-white/5 border-white/10 hover:bg-white/10 hover:-translate-y-1"
          )}>
            {!isLight && <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/5 blur-[40px] rounded-full group-hover:bg-cyan-500/10 transition-colors pointer-events-none"></div>}
            
            <div className="flex justify-between items-start mb-6 relative z-10">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 shadow-lg overflow-hidden shrink-0 border-2 border-white/10 p-[2px]">
                <img src={nurse.image} alt={nurse.name} className="w-full h-full object-cover rounded-xl" />
              </div>
              <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button className={clsx("p-2 rounded-lg transition-colors", isLight ? "bg-slate-100 hover:bg-slate-200 text-slate-600" : "bg-slate-800 hover:bg-slate-700 text-white")} title="Edit"><Edit className="w-4 h-4" /></button>
                <button className={clsx("p-2 rounded-lg transition-colors", isLight ? "bg-rose-50 hover:bg-rose-100 text-rose-600" : "bg-rose-500/10 hover:bg-rose-500/20 text-rose-400")} title="Delete"><Trash2 className="w-4 h-4" /></button>
              </div>
            </div>

            <div className="relative z-10 flex flex-col h-full">
              <div>
                <h3 className={clsx("text-xl font-bold font-display mb-1", isLight ? "text-slate-800" : "text-white")}>{nurse.name}</h3>
                <p className={clsx("text-sm mb-4", isLight ? "text-slate-500" : "text-slate-400")}>Age: {nurse.age} yrs</p>
                
                <div className="space-y-3 mb-6">
                  <div className={clsx("flex items-center gap-3 text-sm", isLight ? "text-slate-600" : "text-slate-300")}>
                    <Phone className={clsx("w-4 h-4 shrink-0", isLight ? "text-cyan-600" : "text-cyan-400")} />
                    <span>{nurse.phone}</span>
                  </div>
                  <div className={clsx("flex items-center gap-3 text-sm", isLight ? "text-slate-600" : "text-slate-300")}>
                    <MapPin className={clsx("w-4 h-4 shrink-0", isLight ? "text-cyan-600" : "text-cyan-400")} />
                    <span>{nurse.place}</span>
                  </div>
                </div>
              </div>

              <div className="mt-auto">
                <div className="flex items-center justify-between pb-4">
                  <span className={clsx("px-3 py-1 text-xs font-bold rounded-full",
                    nurse.status === 'Active' ? (isLight ? "bg-emerald-100 text-emerald-700" : "bg-emerald-500/20 text-emerald-400")
                    : (isLight ? "bg-amber-100 text-amber-700" : "bg-amber-500/20 text-amber-400")
                  )}>
                    {nurse.status}
                  </span>
                  
                  <span className={clsx("text-xs font-medium uppercase tracking-wider", isLight ? "text-slate-500" : "text-slate-500")}>
                    {nurse.shift} Shift
                  </span>
                </div>
                
                <div className="pt-4 border-t border-white/10">
                  <button className={clsx("w-full py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 border transition-colors", 
                    isLight ? "border-slate-200 text-slate-700 hover:bg-slate-50" : "border-white/10 text-white hover:bg-white/5"
                  )}>
                    <CalendarDays className="w-4 h-4" /> View Attendance
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
