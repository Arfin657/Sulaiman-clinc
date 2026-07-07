import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Download, Search } from 'lucide-react';
import { clsx } from 'clsx';
import type { Theme, Role } from '../types';
import { getThemeClasses } from '../utils/theme';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format } from 'date-fns';
import { drawPdfHeader } from '../utils/pdfGenerator';
import { useTheme } from '../context/ThemeContext';

interface StockReportViewProps {
  theme: Theme;
  role: Role;
}

export function StockReportView({ theme, role }: StockReportViewProps) {
  const isLight = theme === 'white';
  const themeStyles = getThemeClasses(theme);
  const { logoUrl } = useTheme();

  const [activeTab, setActiveTab] = useState<'daily' | 'monthly' | 'yearly'>('daily');
  const [reportData, setReportData] = useState<any>({ daily: [], monthly: [], yearly: [] });
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const res = await fetch('/api/stock-report');
      const data = await res.json();
      setReportData(data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleDownloadPDF = async (title: string, columns: string[], rows: any[][]) => {
    try {
      const doc = new jsPDF({ compress: true });
      let startY = await drawPdfHeader(doc, logoUrl || '');
      
      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.text(title, 14, startY);
      
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text(`Generated on: ${format(new Date(), 'dd MMM yyyy, hh:mm a')}`, 14, startY + 6);
      startY += 12;

      autoTable(doc, {
        startY,
        head: [columns],
        body: rows,
        theme: 'grid',
        styles: { fontSize: 9, cellPadding: 3 },
        headStyles: { fillColor: [15, 23, 42], textColor: 255, fontStyle: 'bold' }
      });

      doc.save(`${title.replace(/\s+/g, '_').toLowerCase()}.pdf`);
    } catch (e) {
      console.error(e);
    }
  };

  // Filter by search query
  const isFeeItemData = (medicineName: string, medicineType: string) => {
    const type = (medicineType || '').toLowerCase();
    const name = (medicineName || '').toLowerCase();
    return type === 'fees' || 
           type.includes('fee') ||
           name.includes('fee') || 
           name.includes('fees') || 
           name.includes('consultation') || 
           name.includes('charge') || 
           name.includes('charges');
  };

  const filteredData = useMemo(() => {
    const rawData = reportData[activeTab] || [];
    return rawData.filter((item: any) => 
      !isFeeItemData(item.medicineName, item.category) &&
      (item.medicineName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.category && item.category.toLowerCase().includes(searchQuery.toLowerCase())))
    );
  }, [reportData, activeTab, searchQuery]);

  // Sort by Highest Quantity Sold → Lowest Quantity Sold
  const currentData = useMemo(() => [...filteredData].sort((a: any, b: any) => b.quantity - a.quantity), [filteredData]);

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const paginatedData = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(currentData.length / itemsPerPage));
    const safeCurrentPage = Math.min(currentPage, totalPages);
    const start = (safeCurrentPage - 1) * itemsPerPage;
    const paginatedList = currentData.slice(start, start + itemsPerPage);
    return { paginatedList, totalPages, safeCurrentPage, start };
  }, [currentData, currentPage, itemsPerPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, searchQuery, currentData.length]);

  const renderPagination = (totalPages: number, safeCurrentPage: number) => {
    if (totalPages <= 1) return null;
    return (
      <div className="flex justify-center items-center gap-2 mt-6">
        <button 
          onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
          disabled={safeCurrentPage === 1}
          className={clsx("px-4 py-2 rounded-lg font-bold text-sm transition-colors", 
            safeCurrentPage === 1 
              ? "opacity-50 cursor-not-allowed text-slate-400" 
              : isLight ? "bg-slate-100 hover:bg-slate-200 text-black" : "bg-white/10 hover:bg-white/20 text-white"
          )}
        >
          Previous
        </button>
        <div className="flex items-center gap-1 overflow-x-auto max-w-[200px] sm:max-w-none">
          {Array.from({ length: totalPages }).map((_, i) => (
            <button key={i} onClick={() => setCurrentPage(i + 1)} className={clsx("w-8 h-8 flex items-center justify-center rounded-lg font-bold text-sm transition-all flex-shrink-0", safeCurrentPage === i + 1 ? "bg-cyan-500 text-white shadow-md" : isLight ? "hover:bg-slate-100 text-slate-600" : "hover:bg-white/10 text-slate-300")}>{i + 1}</button>
          ))}
        </div>
        <button 
          onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
          disabled={safeCurrentPage === totalPages}
          className={clsx("px-4 py-2 rounded-lg font-bold text-sm transition-colors", 
            safeCurrentPage === totalPages 
              ? "opacity-50 cursor-not-allowed text-slate-400" 
              : isLight ? "bg-slate-100 hover:bg-slate-200 text-black" : "bg-white/10 hover:bg-white/20 text-white"
          )}
        >
          Next
        </button>
      </div>
    );
  };


  const cardClass = clsx("p-6 rounded-3xl border backdrop-blur-xl", isLight ? "bg-white border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10");
  const btnClass = "px-4 py-2 bg-cyan-600 text-white font-bold rounded-xl hover:bg-cyan-700 transition-colors flex items-center gap-2 whitespace-nowrap text-sm";
  const inputClass = clsx(
    "w-full px-4 py-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all font-medium text-sm",
    isLight 
      ? "bg-white border-slate-200 text-slate-800 placeholder-slate-400" 
      : "bg-slate-900/50 border-white/10 text-white placeholder-slate-500"
  );

  const getTitle = () => {
    if (activeTab === 'daily') return 'Daily Moving Stock';
    if (activeTab === 'monthly') return 'Monthly Moving Stock';
    return 'Yearly Moving Stock';
  };

  const getPeriodHeader = () => {
    if (activeTab === 'daily') return 'Date';
    if (activeTab === 'monthly') return 'Month';
    return 'Year';
  };

  const getPeriodValue = (item: any) => {
    if (activeTab === 'daily') return item.date || '-';
    if (activeTab === 'monthly') return item.month || '-';
    return item.year || '-';
  };

  return (
    <div className="flex flex-col gap-6 lg:gap-8 h-full">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className={clsx("text-3xl font-bold font-display tracking-tight mb-2", isLight ? "text-black" : "text-white")}>
            Stock Reports
          </h1>
          <p className={clsx("text-sm font-medium", isLight ? "text-black" : "text-slate-400")}>
            View and download daily, monthly, and yearly medicine moving stock reports
          </p>
        </div>
      </div>

      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="w-full max-w-xs">
          <label className={clsx("block mb-1 text-xs font-bold uppercase", isLight ? "text-black" : "text-slate-400")}>Select Report View</label>
          <select
            value={activeTab}
            onChange={(e) => setActiveTab(e.target.value as any)}
            className={inputClass}
          >
            <option value="daily">Daily Moving Stock</option>
            <option value="monthly">Monthly Moving Stock</option>
            <option value="yearly">Yearly Moving Stock</option>
          </select>
        </div>

        <div className="w-full max-w-xs">
          <label className={clsx("block mb-1 text-xs font-bold uppercase", isLight ? "text-black" : "text-slate-400")}>Search Reports</label>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search medicine or category..." 
              value={searchQuery} 
              onChange={e => setSearchQuery(e.target.value)} 
              className={clsx(inputClass, "pl-9")} 
            />
          </div>
        </div>
      </div>

      <div className={cardClass}>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <h2 className={clsx("text-xl font-bold", isLight ? "text-black" : "text-white")}>{getTitle()}</h2>
          <button 
            onClick={() => handleDownloadPDF(
              getTitle(), 
              ['Rank', 'Medicine Name', 'Quantity Sold'], 
              currentData.map((d: any, idx: number) => [
                (idx + 1).toString(),
                d.medicineName, 
                d.quantity.toString()
              ])
            )}
            className={btnClass}
          >
            <Download className="w-4 h-4" /> PDF Download
          </button>
        </div>
        <div className="overflow-x-auto border rounded-2xl border-black/5 dark:border-white/10">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className={clsx("text-xs uppercase tracking-widest border-b", isLight ? "text-black border-slate-200 bg-slate-50" : "text-slate-400 border-white/10 bg-black/10")}>
                <th className="p-4 font-semibold w-24">Rank</th>
                <th className="p-4 font-semibold">Medicine Name</th>
                <th className="p-4 font-semibold">Quantity Sold</th>
              </tr>
            </thead>
            <tbody className={clsx("text-sm", isLight ? "text-black" : "text-slate-300")}>
              {paginatedData.paginatedList.map((d: any, i: number) => (
                <tr key={i} className={clsx("border-b last:border-0", isLight ? "border-slate-100 hover:bg-slate-50" : "border-white/5 hover:bg-white/5")}>
                  <td className="p-4 font-bold text-slate-500">#{paginatedData.start + i + 1}</td>
                  <td className="p-4 font-bold">{d.medicineName}</td>
                  <td className="p-4 font-bold text-emerald-500">{d.quantity}</td>
                </tr>
              ))}
              {currentData.length === 0 && (
                <tr>
                  <td colSpan={3} className="p-8 text-center text-slate-500 font-semibold">
                    No matching stock reports recorded for this period.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {renderPagination(paginatedData.totalPages, paginatedData.safeCurrentPage)}
      </div>
    </div>
  );
}
