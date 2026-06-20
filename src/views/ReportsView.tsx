import React, { useState, useEffect } from 'react';
import { clsx } from 'clsx';
import { Download, FileText, CalendarDays, TrendingUp, Users, Activity, FileDown, RefreshCw, DollarSign, Wallet, Percent, ShieldCheck } from 'lucide-react';
import type { Theme } from '../types';

export function ReportsView({ theme }: { theme: Theme }) {
  const isLight = theme === 'light';
  
  const [bills, setBills] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedDateFilter, setSelectedDateFilter] = useState(() => {
    return new Date().toISOString().substring(0, 10); // Default to today's date
  });

  const fetchReportData = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/billing');
      if (response.ok) {
        const data = await response.json();
        setBills(data);
      }
    } catch (e) {
      console.error("Failed to sync report data:", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchReportData();
  }, []);

  // Filter bills to matching date (ignoring timestamp)
  const filteredBills = bills.filter(b => {
    const billDate = new Date(b.createdAt).toISOString().substring(0, 10);
    return billDate === selectedDateFilter;
  });

  // Calculate Revenue Summary stats
  const totalSubtotal = filteredBills.reduce((sum, b) => {
    const gross = (b.items || []).reduce((acc: number, item: any) => acc + (item.quantity * parseFloat(item.unitPrice)), 0);
    return sum + (gross || parseFloat(b.totalAmount));
  }, 0);

  const totalDiscount = filteredBills.reduce((sum, b) => sum + (parseFloat(b.discount) || 0), 0);
  const totalNetRevenue = filteredBills.reduce((sum, b) => sum + parseFloat(b.totalAmount), 0);
  
  const cashNetRevenue = filteredBills.filter(b => b.paymentMethod === 'Cash').reduce((sum, b) => sum + parseFloat(b.totalAmount), 0);
  const upiNetRevenue = filteredBills.filter(b => b.paymentMethod === 'UPI').reduce((sum, b) => sum + parseFloat(b.totalAmount), 0);

  const handleDownloadCSV = () => {
    if (filteredBills.length === 0) {
      alert("No report data available for the chosen date.");
      return;
    }

    // Build the CSV string with all requested fields
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Bill Number,Patient Name,Mobile Number,Doctor Name,Medicines Sold,Quantity,Amount,Discount,Payment Method,Date and Time\r\n";

    filteredBills.forEach(b => {
      const formattedDate = new Date(b.createdAt).toLocaleString().replace(/,/g, '');
      if (b.items && b.items.length > 0) {
        b.items.forEach((item: any) => {
          csvContent += `"${b.billNumber}","${b.patientName}","${b.mobileNumber || ''}","${b.doctorName}","${item.medicineName}","${item.quantity}","${item.amount}","${b.discount}","${b.paymentMethod}","${formattedDate}"\r\n`;
        });
      } else {
        csvContent += `"${b.billNumber}","${b.patientName}","${b.mobileNumber || ''}","${b.doctorName}","N/A","0","${b.totalAmount}","${b.discount}","${b.paymentMethod}","${formattedDate}"\r\n`;
      }
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Sulaiman_Clinic_Report_${selectedDateFilter}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex flex-col gap-6 lg:gap-8 h-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className={clsx("text-3xl font-display font-bold tracking-tight", isLight ? "text-slate-800" : "text-white")}>System Reports</h2>
          <p className={clsx("text-sm mt-1", isLight ? "text-slate-500" : "text-slate-400")}>Database-driven daily synchronization & transactions audit</p>
        </div>
        
        <div className="flex items-center gap-3">
          <button 
            onClick={fetchReportData}
            title="Refresh statistics"
            className={clsx("p-2 rounded-xl border transition-colors", 
              isLight ? "border-slate-200 text-slate-600 hover:bg-slate-100" : "border-white/10 text-slate-300 hover:bg-white/5"
            )}
          >
            <RefreshCw className={clsx("w-4 h-4", isLoading && "animate-spin")} />
          </button>
          
          <button 
            onClick={handleDownloadCSV}
            className={clsx("px-4 py-2.5 rounded-xl text-sm font-bold shadow-lg flex items-center gap-2 transition-transform hover:scale-105 active:scale-95", 
              isLight ? "bg-cyan-500 text-white shadow-cyan-200/50" : "bg-cyan-500 text-slate-950 shadow-cyan-500/20"
            )}
          >
            <Download className="w-4 h-4" /> Export Today's Sheets
          </button>
        </div>
      </div>

      {/* Date Filter & Revenue Summary */}
      <div className={clsx("p-6 rounded-3xl border backdrop-blur-xl", 
        isLight ? "bg-white/60 border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
      )}>
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div>
            <h3 className={clsx("text-lg font-bold font-display", isLight ? "text-slate-800" : "text-white")}>Revenue Summary Panel</h3>
            <p className="text-xs text-slate-500">Select reporting date to query live transaction logs</p>
          </div>
          
          <input 
            type="date" 
            value={selectedDateFilter}
            onChange={(e) => setSelectedDateFilter(e.target.value)}
            className={clsx("px-4 py-2 text-sm rounded-xl outline-none border font-semibold", 
              isLight ? "bg-white border-slate-200 text-slate-700" : "bg-slate-900 border-white/10 text-white"
            )}
          />
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-cyan-500/5 border border-cyan-500/10 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-cyan-500/10 text-cyan-400">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-500 tracking-wider">Gross Sales</span>
              <p className={clsx("text-xl font-bold font-display", isLight ? "text-slate-800" : "text-white")}>₹{totalSubtotal.toFixed(2)}</p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-orange-500/5 border border-orange-500/10 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-orange-500/10 text-orange-400">
              <Percent className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-500 tracking-wider">Discounts Allowed</span>
              <p className={clsx("text-xl font-bold font-display", isLight ? "text-slate-800" : "text-white")}>₹{totalDiscount.toFixed(2)}</p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/10 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-500 tracking-wider">Net Revenue</span>
              <p className="text-xl font-bold font-display text-emerald-400">₹{totalNetRevenue.toFixed(2)}</p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-blue-500/5 border border-blue-500/10 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-blue-500/10 text-blue-400">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-500 tracking-wider">UPI / Cash Split</span>
              <p className={clsx("text-xs font-semibold mt-1", isLight ? "text-slate-800" : "text-white")}>UPI: ₹{upiNetRevenue.toFixed(2)} | Cash: ₹{cashNetRevenue.toFixed(2)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Billing Reports Grid */}
      <div className={clsx("p-6 rounded-3xl border backdrop-blur-xl", 
        isLight ? "bg-white/60 border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
      )}>
        <h3 className={clsx("text-lg font-bold font-display mb-4", isLight ? "text-slate-800" : "text-white")}>
          Dynamic Bill Audit Report ({filteredBills.length} Invoices logged)
        </h3>

        <div className="overflow-x-auto border border-white/5 rounded-2xl">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className={clsx("text-[10px] uppercase tracking-widest border-b bg-black/25", 
                isLight ? "text-slate-500 border-slate-200 bg-slate-100" : "text-slate-400 border-white/10"
              )}>
                <th className="p-3 font-bold">Bill Number</th>
                <th className="p-3 font-bold">Patient & Mobile</th>
                <th className="p-3 font-bold">Doctor Name</th>
                <th className="p-3 font-bold">Medicines Sold (Qty x Cost)</th>
                <th className="p-3 font-bold text-right">Discount</th>
                <th className="p-3 font-bold text-center">Payment</th>
                <th className="p-3 font-bold text-right">Net Amount</th>
                <th className="p-3 font-bold">Date & Time</th>
              </tr>
            </thead>
            <tbody className="text-xs divide-y divide-white/5">
              {filteredBills.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-12 text-center text-slate-500">
                    No transactions generated in the database on {selectedDateFilter}.
                  </td>
                </tr>
              ) : (
                filteredBills.map((b) => {
                  const billItems = b.items || [];
                  return (
                    <tr key={b.id} className={clsx("transition-colors", isLight ? "hover:bg-slate-50" : "hover:bg-white/5")}>
                      <td className="p-3 font-bold text-cyan-400">{b.billNumber}</td>
                      <td className="p-3">
                        <div className={clsx("font-semibold", isLight ? "text-slate-800" : "text-white")}>{b.patientName}</div>
                        <div className="text-[10px] text-slate-500">{b.mobileNumber || 'N/A'}</div>
                      </td>
                      <td className="p-3 text-slate-400">{b.doctorName}</td>
                      <td className="p-3">
                        {billItems.length === 0 ? (
                          <span className="text-slate-500 italic">No medicinal items</span>
                        ) : (
                          <div className="space-y-0.5">
                            {billItems.map((item: any, i: number) => (
                              <div key={i} className="text-slate-300">
                                <span className={clsx("font-medium", isLight ? "text-slate-800" : "text-white")}>{item.medicineName}</span>
                                <span className="text-[10px] text-slate-500 ml-1">({item.quantity} × ₹{parseFloat(item.unitPrice).toFixed(2)})</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="p-3 text-right text-orange-400">₹{parseFloat(b.discount).toFixed(2)}</td>
                      <td className="p-3 text-center">
                        <span className={clsx("px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase", 
                          b.paymentMethod === 'UPI' ? "bg-blue-500/10 text-blue-400 border border-blue-500/20" : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                        )}>
                          {b.paymentMethod}
                        </span>
                      </td>
                      <td className="p-3 text-right font-bold text-emerald-400">₹{parseFloat(b.totalAmount).toFixed(2)}</td>
                      <td className="p-3 text-slate-500 whitespace-nowrap">
                        {new Date(b.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
