import React, { useState, useEffect, useMemo, useCallback, useDeferredValue } from 'react';
import { clsx } from 'clsx';
import { Download, FileText, CalendarDays, FileDown, Search, User } from 'lucide-react';
import type { Theme } from '../types';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format, subDays, startOfMonth, startOfYear, endOfMonth, endOfYear, getMonth, getYear, setMonth, setYear } from 'date-fns';
import { useRealtimeUpdates } from '../hooks/useRealtimeUpdates';
import { useTheme } from '../context/ThemeContext';
import { getLogoBase64 } from '../utils/pdfHelpers';
import { generateSharedBillingPDF, drawPdfHeader } from '../utils/pdfGenerator';

export function ReportsView({ theme }: { theme: Theme }) {
  const { logoUrl } = useTheme();
  const isLight = theme === 'white';
  
  const [bills, setBills] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'billing_search'|'daily'|'weekly'|'monthly'|'yearly'|'custom'|'patient_details'>('billing_search');
  
  // States for billing search
  const [billingSearchQuery, setBillingSearchQuery] = useState('');
  const [billingSearchType, setBillingSearchType] = useState<'billNumber' | 'patientName' | 'mobileNumber' | 'doctorName'>('billNumber');
  const [isBillingSearched, setIsBillingSearched] = useState(false);
  const [billingSearchResults, setBillingSearchResults] = useState<any[]>([]);

  // States for weekly
  const [weeklyStart, setWeeklyStart] = useState(() => format(new Date(), 'yyyy-MM-dd'));
  
  // States for monthly
  const [selectedMonth, setSelectedMonth] = useState(getMonth(new Date()));
  const [selectedYearMonth, setSelectedYearMonth] = useState(getYear(new Date()));

  // States for yearly
  const [selectedYear, setSelectedYear] = useState(getYear(new Date()));

  // States for custom
  const [customStart, setCustomStart] = useState(() => format(new Date(), 'yyyy-MM-dd'));
  const [customEnd, setCustomEnd] = useState(() => format(new Date(), 'yyyy-MM-dd'));
  const [isCustomSearched, setIsCustomSearched] = useState(false);

  // Patient details searching state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchType, setSearchType] = useState<'name' | 'mobile'>('name');
  const [isPatientSearched, setIsPatientSearched] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<{ patientName: string, mobileNumber: string } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchReportData = async () => {
    try {
      const response = await fetch('/api/billing');
      if (response.ok) {
        const data = await response.json();
        setBills(data);
      }
    } catch (e) {
      
    }
  };

  useEffect(() => {
    fetchReportData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useRealtimeUpdates(['bills'], () => {
    fetchReportData();
  });

  // Calculate distinct patients list from billing records
  const distinctPatients = useMemo(() => {
    const distinctPatientsMap = new Map<string, { patientName: string, mobileNumber: string, age?: string, gender?: string }>();
    bills.forEach((b: any) => {
      const pName = (b.patientName || '').trim();
      if (!pName) return;
      const mNum = (b.mobileNumber || '').trim();
      const key = `${pName.toLowerCase()}_${mNum}`;
      const existing = distinctPatientsMap.get(key);
      if (!existing) {
        distinctPatientsMap.set(key, { 
          patientName: pName, 
          mobileNumber: mNum,
          age: b.age,
          gender: b.gender
        });
      }
    });
    return Array.from(distinctPatientsMap.values());
  }, [bills]);

  const filteredPatients = useMemo(() => {
    return isPatientSearched && searchQuery.trim() !== '' ? distinctPatients.filter((p: { patientName: string, mobileNumber: string }) => {
      if (searchType === 'name') {
        return p.patientName.toLowerCase().includes(searchQuery.toLowerCase());
      } else {
        return p.mobileNumber.includes(searchQuery);
      }
    }) : [];
  }, [distinctPatients, isPatientSearched, searchQuery, searchType]);

  const getFilteredBillsForActiveTab = useCallback(() => {
    const now = new Date();
    let result = [];
    if (activeTab === 'daily') {
      const todayString = format(now, 'yyyy-MM-dd');
      result = bills.filter(b => format(new Date(b.createdAt), 'yyyy-MM-dd') === todayString);
    } else if (activeTab === 'weekly') {
      const startDate = new Date(weeklyStart);
      const endDate = new Date(startDate);
      endDate.setDate(endDate.getDate() + 6);
      result = bills.filter(b => {
        const d = new Date(b.createdAt);
        return d >= startDate && d <= endDate;
      });
    } else if (activeTab === 'monthly') {
      const date = new Date(selectedYearMonth, selectedMonth, 1);
      const startDate = startOfMonth(date);
      const endDate = endOfMonth(date);
      result = bills.filter(b => {
        const d = new Date(b.createdAt);
        return d >= startDate && d <= endDate;
      });
    } else if (activeTab === 'yearly') {
      const date = new Date(selectedYear, 0, 1);
      const startDate = startOfYear(date);
      const endDate = endOfYear(date);
      result = bills.filter(b => {
        const d = new Date(b.createdAt);
        return d >= startDate && d <= endDate;
      });
    } else if (activeTab === 'custom' && isCustomSearched) {
      const startDate = new Date(customStart);
      startDate.setHours(0, 0, 0, 0);
      const endDate = new Date(customEnd);
      endDate.setHours(23, 59, 59, 999);
      result = bills.filter(b => {
        const d = new Date(b.createdAt);
        return d >= startDate && d <= endDate;
      });
    }
    return result.sort((a, b) => {
      const numA = parseInt((a.billNumber || '').replace(/[^0-9]/g, ''), 10) || 0;
      const numB = parseInt((b.billNumber || '').replace(/[^0-9]/g, ''), 10) || 0;
      return numA - numB;
    });
  }, [bills, activeTab, weeklyStart, selectedYearMonth, selectedMonth, selectedYear, customStart, customEnd, isCustomSearched]);

  const activeFilteredBills = useMemo(() => getFilteredBillsForActiveTab(), [getFilteredBillsForActiveTab]);

  const { totalRevenue, cashRevenue, upiRevenue } = useMemo(() => {
    let t = 0; let c = 0; let u = 0;
    activeFilteredBills.forEach(b => {
      const amt = parseFloat(b.totalAmount || 0);
      t += amt;
      if (b.paymentMethod === 'Cash') c += amt;
      else if (b.paymentMethod === 'UPI') u += amt;
      else if (b.paymentMethod === 'Mixed') {
        c += parseFloat(b.cashAmount || 0);
        u += parseFloat(b.upiAmount || 0);
      }
    });
    return { totalRevenue: t, cashRevenue: c, upiRevenue: u };
  }, [activeFilteredBills]);

  const generatePDF = async (mode: 'download' | 'preview') => {
    try {
    let filteredBills = getFilteredBillsForActiveTab();
    let title = "";
    const now = new Date();

    if (activeTab === 'daily') {
      title = `Daily Report - ${format(now, 'dd MMM yyyy')}`;
    } else if (activeTab === 'weekly') {
      const startDate = new Date(weeklyStart);
      const endDate = new Date(startDate);
      endDate.setDate(endDate.getDate() + 6);
      title = `Weekly Report (${format(startDate, 'dd MMM yyyy')} to ${format(endDate, 'dd MMM yyyy')})`;
    } else if (activeTab === 'monthly') {
      const date = new Date(selectedYearMonth, selectedMonth, 1);
      title = `Monthly Report - ${format(date, 'MMMM yyyy')}`;
    } else if (activeTab === 'yearly') {
      title = `Yearly Report - ${selectedYear}`;
    } else if (activeTab === 'custom') {
      title = `Custom Report (${format(new Date(customStart), 'dd MMM yyyy')} to ${format(new Date(customEnd), 'dd MMM yyyy')})`;
    }

    if (filteredBills.length === 0) {
      alert("No data available for the selected period.");
      return;
    }

    const doc = new jsPDF({ compress: true });
    
    let currentY = await drawPdfHeader(doc, logoUrl);

    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text(title, 105, currentY, { align: 'center' });
    currentY += 6;
    
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100);
    doc.text(`Generated Date & Time: ${format(now, 'dd MMM yyyy hh:mm:ss a')}`, 105, currentY, { align: 'center' });
    currentY += 10;

    const totalPatients = filteredBills.length;
    const totalBills = filteredBills.length;
    const cashCollection = filteredBills
      .filter(b => b.paymentMethod === 'Cash' || b.paymentMethod === 'Mixed')
      .reduce((acc, b) => acc + (b.paymentMethod === 'Mixed' ? parseFloat(b.cashAmount || 0) : parseFloat(b.totalAmount)), 0);
    const upiCollection = filteredBills
      .filter(b => b.paymentMethod === 'UPI' || b.paymentMethod === 'Mixed')
      .reduce((acc, b) => acc + (b.paymentMethod === 'Mixed' ? parseFloat(b.upiAmount || 0) : parseFloat(b.totalAmount)), 0);
    const totalCollection = cashCollection + upiCollection;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text("COLLECTION SUMMARY:", 14, currentY);
    currentY += 8;
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(`Total Patients: ${totalPatients}`, 14, currentY);
    currentY += 6;
    doc.text(`Total Bills Issued: ${totalBills}`, 14, currentY);
    currentY += 6;
    doc.text(`Cash Amount: Rs. ${cashCollection.toFixed(2)}`, 14, currentY);
    currentY += 6;
    doc.text(`UPI Amount: Rs. ${upiCollection.toFixed(2)}`, 14, currentY);
    currentY += 8;
    
    doc.setFont("helvetica", "bold");
    doc.setTextColor(14, 165, 233);
    doc.text(`Total Amount: Rs. ${totalCollection.toFixed(2)}`, 14, currentY);
    currentY += 8;

    const tableData = filteredBills.map(b => {
      const items = b.items && b.items.length > 0 
        ? b.items.map((i: any) => `${i.medicineName} (${i.quantity})`).join('\n')
        : 'N/A';
        
      return [
        b.billNumber,
        b.patientName,
        b.doctorName,
        items,
        b.paymentMethod,
        `Rs. ${parseFloat(b.totalAmount).toFixed(2)}`,
        format(new Date(b.createdAt), 'dd MMM yyyy hh:mm a')
      ];
    });

    autoTable(doc, {
      startY: currentY,
      head: [['Bill Number', 'Patient Name', 'Doctor Name', 'Medicines (Qty)', 'Payment', 'Amount', 'Date & Time']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [14, 165, 233] },
      styles: { fontSize: 8 },
    });

    // Footer
    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFont("helvetica", "italic");
      doc.setFontSize(8);
      doc.setTextColor(150);
      doc.text("SULAIMAN CLINIC - Thank You For Visiting", 140, 288);
    }

    if (mode === 'download') {
      doc.save(`Sulaiman_Clinic_${title.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`);
    } else {
      window.open(doc.output('bloburl'), '_blank');
    }
    
    fetch('/api/reports', {
       method: 'POST',
       headers: { 'Content-Type': 'application/json' },
       body: JSON.stringify({ reportType: activeTab })
    }).catch(() => {});
    } catch (e) {
      setErrorMessage("PDF generation failed. Please check your browser settings or try again.");
      setTimeout(() => setErrorMessage(null), 3000);
    }
  };

  const downloadPatientHistoryPDF = async (patient: any, history: any[]) => {
    try {
    const doc = new jsPDF({ compress: true });
    const now = new Date();
    
    let currentY = await drawPdfHeader(doc, logoUrl);
    
    // Patient Details
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.setTextColor(15, 23, 42);
    doc.text("PATIENT DETAILS REPORT", 14, currentY);
    currentY += 8;
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.text(`Patient Name: ${patient.patientName}`, 14, currentY);
    currentY += 6;
    doc.text(`Mobile Number: ${patient.mobileNumber || 'N/A'}`, 14, currentY);
    currentY += 6;
    doc.text(`Report Generated On: ${format(now, 'dd MMM yyyy hh:mm a')}`, 14, currentY);
    currentY += 6;
    
    doc.line(14, currentY, 196, currentY);
    currentY += 6;
    
    // Visit History
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text("VISIT HISTORY", 14, currentY);
    currentY += 8;
    
    // Compile history data for autotable
    const tableData: any[] = [];
    
    history.forEach((b, index) => {
      const visitName = `Visit ${index + 1}`;
      const dateStr = format(new Date(b.createdAt), 'dd-MM-yyyy');
      const timeStr = format(new Date(b.createdAt), 'hh:mm a');
      const doctorName = b.doctorName || 'N/A';
      const paymentMethod = b.paymentMethod || 'N/A';
      
      if (b.items && b.items.length > 0) {
        const medicinesStr = b.items.map((i: any) => i.medicineName).join('\n');
        const quantityStr = b.items.map((i: any) => i.quantity).join('\n');
        
        tableData.push([
          visitName,
          dateStr,
          timeStr,
          doctorName,
          medicinesStr,
          quantityStr,
          paymentMethod
        ]);
      } else {
        tableData.push([
          visitName,
          dateStr,
          timeStr,
          doctorName,
          'N/A',
          'N/A',
          paymentMethod
        ]);
      }
    });
    
    autoTable(doc, {
      startY: currentY,
      head: [['Visit', 'Date', 'Time', 'Doctor Name', 'Medicine Name', 'Quantity', 'Payment Method']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [14, 165, 233] },
      styles: { fontSize: 9, cellPadding: 4 },
    });
    
    // Footer
    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFont("helvetica", "italic");
      doc.setFontSize(8);
      doc.setTextColor(150);
      doc.text("SULAIMAN CLINIC - Thank You For Visiting", 140, 288);
    }
    
    doc.save(`Patient_Details_${patient.patientName.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`);
    } catch (e) {
      setErrorMessage("Patient history PDF generation failed. Please try again.");
      setTimeout(() => setErrorMessage(null), 3000);
    }
  };

  const handleBillingSearch = () => {
    if (!billingSearchQuery.trim()) {
      setBillingSearchResults([]);
      setIsBillingSearched(true);
      return;
    }
    const lowerQuery = billingSearchQuery.toLowerCase();
    const results = bills.filter(b => {
      if (billingSearchType === 'billNumber') return b.billNumber?.toLowerCase().includes(lowerQuery);
      if (billingSearchType === 'patientName') return b.patientName?.toLowerCase().includes(lowerQuery);
      if (billingSearchType === 'mobileNumber') return b.mobileNumber?.toLowerCase().includes(lowerQuery);
      if (billingSearchType === 'doctorName') return b.doctorName?.toLowerCase().includes(lowerQuery);
      return false;
    }).sort((a, b) => {
      const numA = parseInt((a.billNumber || '').replace(/[^0-9]/g, ''), 10) || 0;
      const numB = parseInt((b.billNumber || '').replace(/[^0-9]/g, ''), 10) || 0;
      return numA - numB;
    });
    setBillingSearchResults(results);
    setIsBillingSearched(true);
  };

  const generateBillingPDF = async (bill: any) => {
    try {
      await generateSharedBillingPDF(bill, logoUrl);
    } catch (e) {
      setErrorMessage("Bill PDF generation failed. Please try again.");
      setTimeout(() => setErrorMessage(null), 3000);
    }
  };

  return (
    <div className="flex flex-col gap-6 lg:gap-8 h-full">
      {/* Header */}
      <div>
        <h2 className={clsx("text-3xl font-display font-bold tracking-tight", isLight ? "text-black" : "text-white")}>Reports Module</h2>
        <p className={clsx("text-sm mt-1 mb-6", isLight ? "text-black" : "text-slate-400")}>Generate PDF reports directly from the central database</p>
      </div>

      {errorMessage && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-sm font-semibold animate-in fade-in duration-200">
          {errorMessage}
        </div>
      )}

      <div className="w-full max-w-xs mb-4">
        <select
          value={activeTab}
          onChange={(e) => setActiveTab(e.target.value as any)}
          className={clsx(
            "w-full px-4 py-3 rounded-xl border text-sm focus:outline-none transition-all font-semibold appearance-none cursor-pointer",
            isLight 
              ? "bg-white border-slate-200 text-slate-800 focus:border-cyan-500" 
              : "bg-slate-900/50 border-white/10 text-white focus:border-cyan-500"
          )}
        >
          <option value="billing_search">Billing Search</option>
          <option value="daily">Daily Report</option>
          <option value="weekly">Weekly Report</option>
          <option value="monthly">Monthly Report</option>
          <option value="yearly">Yearly Report</option>
          <option value="custom">Custom Report</option>
          <option value="patient_details">Patient Details</option>
        </select>
      </div>

      <div className={clsx("p-8 rounded-3xl border backdrop-blur-xl flex flex-col gap-6", 
        isLight ? "bg-white border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
      )}>
        {activeTab === 'billing_search' && (
          <div className="animate-in fade-in zoom-in-95 duration-300">
            <h3 className={clsx("text-xl font-bold mb-2", isLight ? "text-black" : "text-white")}>Billing Search</h3>
            <p className={clsx("text-sm mb-6", isLight ? "text-black" : "text-slate-400")}>Search and download individual patient bills.</p>

            <div className="flex flex-col md:flex-row gap-4 mb-6 items-end">
              <div className="flex-1 w-full max-w-xs">
                <label className={clsx("block text-sm font-bold mb-2", isLight ? "text-black" : "text-slate-300")}>Search By</label>
                <select 
                  value={billingSearchType}
                  onChange={(e) => setBillingSearchType(e.target.value as any)}
                  className={clsx("w-full px-4 py-3 text-sm rounded-xl outline-none border font-semibold appearance-none", 
                    isLight ? "bg-white border-slate-200 text-black focus:border-cyan-500" : "bg-slate-900 border-white/10 text-white focus:border-cyan-500"
                  )}
                >
                  <option value="billNumber">Bill Number</option>
                  <option value="patientName">Patient Name</option>
                  <option value="mobileNumber">Mobile Number</option>
                  <option value="doctorName">Doctor Name</option>
                </select>
              </div>

              <div className="flex-1 w-full">
                <label className={clsx("block text-sm font-bold mb-2", isLight ? "text-black" : "text-slate-300")}>Search Term</label>
                <div className="flex gap-4">
                  <div className="relative flex-1">
                    <Search className="absolute left-4 top-3.5 w-4 h-4 text-slate-500" />
                    <input 
                      type="text" 
                      placeholder="Enter search term..."
                      value={billingSearchQuery}
                      onChange={(e) => { setBillingSearchQuery(e.target.value); setIsBillingSearched(false); }}
                      onKeyDown={(e) => { if (e.key === 'Enter') handleBillingSearch(); }}
                      className={clsx("w-full pl-11 pr-4 py-3 text-sm rounded-xl outline-none border font-semibold", 
                        isLight ? "bg-white border-slate-200 text-black focus:border-cyan-500" : "bg-slate-900 border-white/10 text-white focus:border-cyan-500"
                      )}
                    />
                  </div>
                  <button 
                    onClick={handleBillingSearch}
                    className="px-6 py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold transition-colors flex items-center justify-center"
                  >
                    Search
                  </button>
                </div>
              </div>
            </div>

            {isBillingSearched && (
              <div className="space-y-4">
                <h4 className={clsx("text-xs font-bold uppercase tracking-widest mb-4", isLight ? "text-black" : "text-cyan-400")}>
                  Search Results ({billingSearchResults.length})
                </h4>
                {billingSearchResults.length === 0 ? (
                  <p className={clsx("text-sm", isLight ? "text-black" : "text-slate-400")}>No bills found matching your search.</p>
                ) : (
                  <div className="grid grid-cols-1 gap-4">
                    {billingSearchResults.map((bill, i) => (
                      <div key={i} className={clsx("p-6 rounded-3xl border flex flex-col md:flex-row justify-between gap-6 relative", isLight ? "bg-white border-slate-200 shadow-sm" : "bg-black/20 border-white/10")}>
                        <div className="absolute top-6 right-6">
                          <button onClick={() => generateBillingPDF(bill)} className="px-4 py-2 rounded-xl bg-cyan-600/10 text-cyan-600 hover:bg-cyan-600 hover:text-white font-bold text-sm transition-colors flex items-center gap-2" title="Download PDF">
                            <Download className="w-4 h-4" /> PDF Download
                          </button>
                        </div>
                        <div className="flex flex-col gap-4 w-full max-w-2xl">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
                            <div>
                              <p className={clsx("text-xs uppercase tracking-wider mb-1", isLight ? "text-black" : "text-slate-400")}>Bill Number</p>
                              <p className={clsx("font-bold", isLight ? "text-black" : "text-white")}>{bill.billNumber || 'N/A'}</p>
                            </div>
                            <div>
                              <p className={clsx("text-xs uppercase tracking-wider mb-1", isLight ? "text-black" : "text-slate-400")}>Billing Date</p>
                              <p className={clsx("font-bold", isLight ? "text-black" : "text-white")}>{format(new Date(bill.createdAt), 'dd-MM-yyyy')}</p>
                            </div>
                            <div>
                              <p className={clsx("text-xs uppercase tracking-wider mb-1", isLight ? "text-black" : "text-slate-400")}>Patient Name</p>
                              <p className={clsx("font-bold", isLight ? "text-black" : "text-white")}>{bill.patientName}</p>
                            </div>
                            <div>
                              <p className={clsx("text-xs uppercase tracking-wider mb-1", isLight ? "text-black" : "text-slate-400")}>Mobile Number</p>
                              <p className={clsx("font-bold", isLight ? "text-black" : "text-white")}>{bill.mobileNumber || 'N/A'}</p>
                            </div>
                            <div>
                              <p className={clsx("text-xs uppercase tracking-wider mb-1", isLight ? "text-black" : "text-slate-400")}>Doctor Name</p>
                              <p className={clsx("font-bold", isLight ? "text-black" : "text-white")}>{bill.doctorName}</p>
                            </div>
                            <div>
                              <p className={clsx("text-xs uppercase tracking-wider mb-1", isLight ? "text-black" : "text-slate-400")}>Payment Method</p>
                              <p className={clsx("font-bold", isLight ? "text-black" : "text-white")}>{bill.paymentMethod}</p>
                            </div>
                          </div>
                          
                          <div className="pt-4 border-t border-slate-200/20">
                            <p className={clsx("text-xs uppercase tracking-wider mb-2", isLight ? "text-black" : "text-slate-400")}>Medicines Purchased</p>
                            <p className={clsx("text-sm leading-relaxed", isLight ? "text-black" : "text-slate-300")}>
                              {bill.items && bill.items.length > 0 ? (
                                bill.items.map((item: any, idx: number) => (
                                  <span key={idx} className="mr-3 inline-block">
                                    {item.medicineName} × {item.quantity}
                                  </span>
                                ))
                              ) : (
                                "No items recorded"
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-col items-end justify-end pt-4 md:pt-0 mt-4 md:mt-0 border-t md:border-t-0 md:border-l border-slate-200/20 md:pl-6 min-w-[150px]">
                           <p className={clsx("text-xs uppercase tracking-wider mb-1", isLight ? "text-black" : "text-slate-400")}>Total Amount</p>
                           <p className={clsx("text-3xl font-display font-bold", isLight ? "text-cyan-600" : "text-cyan-400")}>₹{bill.totalAmount}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'daily' && (() => {
          const todayBills = activeFilteredBills;
          const totalBillsCount = todayBills.length;
          const totalPatientsCount = Array.from(new Set(todayBills.map(b => (b.patientName || '').trim().toLowerCase()))).length;
          
          const mixedBills = todayBills.filter(b => b.paymentMethod === 'Mixed');
          const mixedCashSum = mixedBills.reduce((acc, b) => acc + parseFloat(b.cashAmount || 0), 0);
          const mixedUpiSum = mixedBills.reduce((acc, b) => acc + parseFloat(b.upiAmount || 0), 0);

          return (
            <div className="animate-in fade-in zoom-in-95 duration-300 flex flex-col gap-6">
              <div>
                <h3 className={clsx("text-xl font-bold mb-1", isLight ? "text-black" : "text-white")}>Daily Report</h3>
                <p className={clsx("text-sm mb-6", isLight ? "text-black" : "text-slate-400")}>Automatically generates today's complete transaction and patient summary.</p>
                
                <div className="flex flex-col sm:flex-row gap-4 mb-6">
                  <button onClick={() => generatePDF('download')} className="w-full sm:w-auto px-6 py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 transition-colors text-white font-bold flex items-center justify-center gap-2">
                    <FileDown className="w-5 h-5" /> Auto Download PDF
                  </button>
                  <button onClick={() => generatePDF('preview')} className={clsx("w-full sm:w-auto px-6 py-3 rounded-xl font-bold flex items-center justify-center gap-2 border transition-colors", isLight ? "border-slate-300 hover:bg-slate-50 text-black" : "border-white/20 hover:bg-white/10 text-white")}>
                    <FileText className="w-5 h-5" /> Preview PDF
                  </button>
                </div>
              </div>

              {/* Summary Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <div className={clsx("p-4 rounded-2xl border flex flex-col justify-between", isLight ? "bg-slate-50 border-slate-200" : "bg-black/20 border-white/5")}>
                  <p className="text-xs text-slate-400 uppercase tracking-wider font-bold mb-1">Total Bills</p>
                  <p className={clsx("text-2xl font-bold font-display", isLight ? "text-black" : "text-white")}>{totalBillsCount}</p>
                </div>
                <div className={clsx("p-4 rounded-2xl border flex flex-col justify-between", isLight ? "bg-slate-50 border-slate-200" : "bg-black/20 border-white/5")}>
                  <p className="text-xs text-slate-400 uppercase tracking-wider font-bold mb-1">Total Patients</p>
                  <p className={clsx("text-2xl font-bold font-display", isLight ? "text-black" : "text-white")}>{totalPatientsCount}</p>
                </div>
                <div className={clsx("p-4 rounded-2xl border flex flex-col justify-between", isLight ? "bg-slate-50 border-slate-200" : "bg-black/20 border-white/5")}>
                  <p className="text-xs text-slate-400 uppercase tracking-wider font-bold mb-1">Cash Collection</p>
                  <p className={clsx("text-2xl font-bold font-display text-emerald-500")}>₹{cashRevenue.toFixed(2)}</p>
                </div>
                <div className={clsx("p-4 rounded-2xl border flex flex-col justify-between", isLight ? "bg-slate-50 border-slate-200" : "bg-black/20 border-white/5")}>
                  <p className="text-xs text-slate-400 uppercase tracking-wider font-bold mb-1">UPI Collection</p>
                  <p className={clsx("text-2xl font-bold font-display text-blue-500")}>₹{upiRevenue.toFixed(2)}</p>
                </div>
                <div className={clsx("p-4 rounded-2xl border flex flex-col justify-between", isLight ? "bg-slate-50 border-slate-200" : "bg-black/20 border-white/5")}>
                  <p className="text-xs text-slate-400 uppercase tracking-wider font-bold mb-1">Total Revenue</p>
                  <p className={clsx("text-2xl font-bold font-display text-cyan-500")}>₹{totalRevenue.toFixed(2)}</p>
                </div>
              </div>

              {/* Mixed Payment Summary Card */}
              <div className={clsx("p-5 rounded-2xl border", isLight ? "bg-slate-50 border-slate-200" : "bg-black/20 border-white/5")}>
                <h4 className={clsx("text-sm font-bold uppercase tracking-wider mb-3", isLight ? "text-black" : "text-cyan-400")}>
                  Mixed Payment Summary
                </h4>
                <p className="text-xs text-slate-400 mb-4">Summary of payments collected via both Cash and UPI payment methods.</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className={clsx("p-4 rounded-xl", isLight ? "bg-white border border-slate-100" : "bg-white/5")}>
                    <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider mb-1">Cash Amount (Mixed Bills)</p>
                    <p className={clsx("text-lg font-bold font-display text-emerald-500")}>₹{mixedCashSum.toFixed(2)}</p>
                  </div>
                  <div className={clsx("p-4 rounded-xl", isLight ? "bg-white border border-slate-100" : "bg-white/5")}>
                    <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider mb-1">UPI Amount (Mixed Bills)</p>
                    <p className={clsx("text-lg font-bold font-display text-blue-500")}>₹{mixedUpiSum.toFixed(2)}</p>
                  </div>
                </div>
              </div>

              {/* Bottom Totals Summary Box */}
              <div className={clsx("p-6 rounded-2xl border mt-4", isLight ? "bg-cyan-500/5 border-cyan-500/20" : "bg-cyan-500/10 border-cyan-500/20")}>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div>
                    <h4 className={clsx("text-base font-bold", isLight ? "text-black" : "text-white")}>Grand Totals Summary</h4>
                    <p className="text-xs text-slate-400 mt-1">Today's overall collections in hand and bank accounts.</p>
                  </div>
                  <div className="flex flex-col gap-2 font-mono text-sm font-bold text-right">
                    <div className={clsx("flex justify-between sm:justify-end gap-8", isLight ? "text-black" : "text-slate-300")}>
                      <span>Cash Collection:</span>
                      <span className="text-emerald-500">₹{cashRevenue.toFixed(2)}</span>
                    </div>
                    <div className={clsx("flex justify-between sm:justify-end gap-8", isLight ? "text-black" : "text-slate-300")}>
                      <span>UPI Collection:</span>
                      <span className="text-blue-500">₹{upiRevenue.toFixed(2)}</span>
                    </div>
                    <div className="border-t border-slate-200/20 pt-2 flex justify-between sm:justify-end gap-8 text-base">
                      <span>Total Revenue:</span>
                      <span className="text-cyan-500">₹{totalRevenue.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {activeTab === 'weekly' && (
          <div className="animate-in fade-in zoom-in-95 duration-300">
            <h3 className={clsx("text-xl font-bold mb-2", isLight ? "text-black" : "text-white")}>Weekly Report</h3>
            <p className={clsx("text-sm mb-6", isLight ? "text-black" : "text-slate-400")}>Select a start date (allows 7 consecutive days limit).</p>
            
            <div className="mb-6 max-w-sm">
              <label className={clsx("block text-sm font-bold mb-2", isLight ? "text-black" : "text-slate-300")}>Select Start Date</label>
              <input 
                type="date" 
                value={weeklyStart}
                onChange={(e) => setWeeklyStart(e.target.value)}
                className={clsx("w-full px-4 py-3 text-sm rounded-xl outline-none border font-semibold", 
                  isLight ? "bg-white border-slate-200 text-black focus:border-cyan-500" : "bg-slate-900 border-white/10 text-white focus:border-cyan-500"
                )}
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              <button onClick={() => generatePDF('download')} className="w-full sm:w-auto px-6 py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 transition-colors text-white font-bold flex items-center justify-center gap-2">
                <Download className="w-5 h-5" /> Download PDF
              </button>
              <button onClick={() => generatePDF('preview')} className="w-full sm:w-auto px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 transition-colors text-white font-bold flex items-center justify-center gap-2">
                <FileText className="w-5 h-5" /> Generate PDF
              </button>
            </div>

            {/* Cash, UPI, and Total collections separately */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t pt-6 border-slate-200/10">
              <div className={clsx("p-4 rounded-2xl border", isLight ? "bg-slate-50 border-slate-200" : "bg-black/20 border-white/5")}>
                <p className="text-xs text-slate-400 uppercase tracking-wider font-bold mb-1">Cash Collection</p>
                <p className={clsx("text-xl font-bold font-display", isLight ? "text-emerald-600" : "text-emerald-400")}>₹{cashRevenue.toFixed(2)}</p>
              </div>
              <div className={clsx("p-4 rounded-2xl border", isLight ? "bg-slate-50 border-slate-200" : "bg-black/20 border-white/5")}>
                <p className="text-xs text-slate-400 uppercase tracking-wider font-bold mb-1">UPI Collection</p>
                <p className={clsx("text-xl font-bold font-display", isLight ? "text-blue-600" : "text-blue-400")}>₹{upiRevenue.toFixed(2)}</p>
              </div>
              <div className={clsx("p-4 rounded-2xl border", isLight ? "bg-slate-50 border-slate-200" : "bg-black/20 border-white/5")}>
                <p className="text-xs text-slate-400 uppercase tracking-wider font-bold mb-1">Total Collection</p>
                <p className={clsx("text-xl font-bold font-display", isLight ? "text-cyan-600" : "text-cyan-400")}>₹{totalRevenue.toFixed(2)}</p>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'monthly' && (
          <div className="animate-in fade-in zoom-in-95 duration-300">
            <h3 className={clsx("text-xl font-bold mb-2", isLight ? "text-black" : "text-white")}>Monthly Report</h3>
            <p className={clsx("text-sm mb-6", isLight ? "text-black" : "text-slate-400")}>Select month and year for full monthly summary.</p>
            
            <div className="mb-6 flex gap-4 max-w-md">
              <div className="flex-1">
                <label className={clsx("block text-sm font-bold mb-2", isLight ? "text-black" : "text-slate-300")}>Month</label>
                <select 
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(Number(e.target.value))}
                  className={clsx("w-full px-4 py-3 text-sm rounded-xl outline-none border font-semibold appearance-none", 
                    isLight ? "bg-white border-slate-200 text-black focus:border-cyan-500" : "bg-slate-900 border-white/10 text-white focus:border-cyan-500"
                  )}
                >
                  {Array.from({ length: 12 }).map((_, i) => (
                    <option key={i} value={i}>{format(new Date(2000, i, 1), 'MMMM')}</option>
                  ))}
                </select>
              </div>
              <div className="flex-1">
                <label className={clsx("block text-sm font-bold mb-2", isLight ? "text-black" : "text-slate-300")}>Year</label>
                <select 
                  value={selectedYearMonth}
                  onChange={(e) => setSelectedYearMonth(Number(e.target.value))}
                  className={clsx("w-full px-4 py-3 text-sm rounded-xl outline-none border font-semibold appearance-none", 
                    isLight ? "bg-white border-slate-200 text-black focus:border-cyan-500" : "bg-slate-900 border-white/10 text-white focus:border-cyan-500"
                  )}
                >
                  {Array.from({ length: 10 }).map((_, i) => {
                    const yr = new Date().getFullYear() - 5 + i;
                    return <option key={yr} value={yr}>{yr}</option>;
                  })}
                </select>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              <button onClick={() => generatePDF('download')} className="w-full sm:w-auto px-6 py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 transition-colors text-white font-bold flex items-center justify-center gap-2">
                <Download className="w-5 h-5" /> Download PDF
              </button>
              <button onClick={() => generatePDF('preview')} className="w-full sm:w-auto px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 transition-colors text-white font-bold flex items-center justify-center gap-2">
                <FileText className="w-5 h-5" /> Generate PDF
              </button>
            </div>

            {/* Cash, UPI, and Total collections separately */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t pt-6 border-slate-200/10">
              <div className={clsx("p-4 rounded-2xl border", isLight ? "bg-slate-50 border-slate-200" : "bg-black/20 border-white/5")}>
                <p className="text-xs text-slate-400 uppercase tracking-wider font-bold mb-1">Cash Collection</p>
                <p className={clsx("text-xl font-bold font-display", isLight ? "text-emerald-600" : "text-emerald-400")}>₹{cashRevenue.toFixed(2)}</p>
              </div>
              <div className={clsx("p-4 rounded-2xl border", isLight ? "bg-slate-50 border-slate-200" : "bg-black/20 border-white/5")}>
                <p className="text-xs text-slate-400 uppercase tracking-wider font-bold mb-1">UPI Collection</p>
                <p className={clsx("text-xl font-bold font-display", isLight ? "text-blue-600" : "text-blue-400")}>₹{upiRevenue.toFixed(2)}</p>
              </div>
              <div className={clsx("p-4 rounded-2xl border", isLight ? "bg-slate-50 border-slate-200" : "bg-black/20 border-white/5")}>
                <p className="text-xs text-slate-400 uppercase tracking-wider font-bold mb-1">Total Collection</p>
                <p className={clsx("text-xl font-bold font-display", isLight ? "text-cyan-600" : "text-cyan-400")}>₹{totalRevenue.toFixed(2)}</p>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'yearly' && (
          <div className="animate-in fade-in zoom-in-95 duration-300">
            <h3 className={clsx("text-xl font-bold mb-2", isLight ? "text-black" : "text-white")}>Yearly Report</h3>
            <p className={clsx("text-sm mb-6", isLight ? "text-black" : "text-slate-400")}>Select year for comprehensive annual summary.</p>
            
            <div className="mb-6 max-w-xs">
              <label className={clsx("block text-sm font-bold mb-2", isLight ? "text-black" : "text-slate-300")}>Year</label>
              <select 
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className={clsx("w-full px-4 py-3 text-sm rounded-xl outline-none border font-semibold appearance-none", 
                  isLight ? "bg-white border-slate-200 text-black focus:border-cyan-500" : "bg-slate-900 border-white/10 text-white focus:border-cyan-500"
                )}
              >
                {Array.from({ length: 10 }).map((_, i) => {
                  const yr = new Date().getFullYear() - 5 + i;
                  return <option key={yr} value={yr}>{yr}</option>;
                })}
              </select>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              <button onClick={() => generatePDF('download')} className="w-full sm:w-auto px-6 py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 transition-colors text-white font-bold flex items-center justify-center gap-2">
                <Download className="w-5 h-5" /> Download PDF
              </button>
              <button onClick={() => generatePDF('preview')} className="w-full sm:w-auto px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 transition-colors text-white font-bold flex items-center justify-center gap-2">
                <FileText className="w-5 h-5" /> Generate PDF
              </button>
            </div>

            {/* Cash, UPI, and Total collections separately */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t pt-6 border-slate-200/10">
              <div className={clsx("p-4 rounded-2xl border", isLight ? "bg-slate-50 border-slate-200" : "bg-black/20 border-white/5")}>
                <p className="text-xs text-slate-400 uppercase tracking-wider font-bold mb-1">Cash Collection</p>
                <p className={clsx("text-xl font-bold font-display", isLight ? "text-emerald-600" : "text-emerald-400")}>₹{cashRevenue.toFixed(2)}</p>
              </div>
              <div className={clsx("p-4 rounded-2xl border", isLight ? "bg-slate-50 border-slate-200" : "bg-black/20 border-white/5")}>
                <p className="text-xs text-slate-400 uppercase tracking-wider font-bold mb-1">UPI Collection</p>
                <p className={clsx("text-xl font-bold font-display", isLight ? "text-blue-600" : "text-blue-400")}>₹{upiRevenue.toFixed(2)}</p>
              </div>
              <div className={clsx("p-4 rounded-2xl border", isLight ? "bg-slate-50 border-slate-200" : "bg-black/20 border-white/5")}>
                <p className="text-xs text-slate-400 uppercase tracking-wider font-bold mb-1">Total Collection</p>
                <p className={clsx("text-xl font-bold font-display", isLight ? "text-cyan-600" : "text-cyan-400")}>₹{totalRevenue.toFixed(2)}</p>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'custom' && (
          <div className="animate-in fade-in zoom-in-95 duration-300">
            <h3 className={clsx("text-xl font-bold mb-2", isLight ? "text-black" : "text-white")}>Custom Date Report</h3>
            <p className={clsx("text-sm mb-6", isLight ? "text-black" : "text-slate-400")}>Select a specific date range.</p>
            
            <div className="mb-6 flex flex-col md:flex-row items-end gap-4 max-w-2xl">
              <div className="flex-1 w-full">
                <label className={clsx("block text-sm font-bold mb-2", isLight ? "text-black" : "text-slate-300")}>From Date</label>
                <input 
                  type="date"
                  value={customStart}
                  onChange={(e) => { setCustomStart(e.target.value); setIsCustomSearched(false); }}
                  className={clsx("w-full px-4 py-3 text-sm rounded-xl outline-none border font-semibold appearance-none", 
                    isLight ? "bg-white border-slate-200 text-black focus:border-cyan-500" : "bg-slate-900 border-white/10 text-white focus:border-cyan-500"
                  )}
                />
              </div>
              <div className="flex-1 w-full">
                <label className={clsx("block text-sm font-bold mb-2", isLight ? "text-black" : "text-slate-300")}>To Date</label>
                <input 
                  type="date"
                  value={customEnd}
                  onChange={(e) => { setCustomEnd(e.target.value); setIsCustomSearched(false); }}
                  className={clsx("w-full px-4 py-3 text-sm rounded-xl outline-none border font-semibold appearance-none", 
                    isLight ? "bg-white border-slate-200 text-black focus:border-cyan-500" : "bg-slate-900 border-white/10 text-white focus:border-cyan-500"
                  )}
                />
              </div>
              <button 
                onClick={() => setIsCustomSearched(true)} 
                className="w-full md:w-auto px-8 py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 transition-colors text-white font-bold"
              >
                Search
              </button>
            </div>

            {isCustomSearched && (
              <>
                <div className="flex flex-col sm:flex-row gap-4 mb-6">
                  <button onClick={() => generatePDF('download')} className="w-full sm:w-auto px-6 py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 transition-colors text-white font-bold flex items-center justify-center gap-2">
                    <Download className="w-5 h-5" /> Download PDF
                  </button>
                  <button onClick={() => generatePDF('preview')} className="w-full sm:w-auto px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 transition-colors text-white font-bold flex items-center justify-center gap-2">
                    <FileText className="w-5 h-5" /> Generate PDF
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t pt-6 border-slate-200/10">
                  <div className={clsx("p-4 rounded-2xl border", isLight ? "bg-slate-50 border-slate-200" : "bg-black/20 border-white/5")}>
                    <p className="text-xs text-slate-400 uppercase tracking-wider font-bold mb-1">Cash Collection</p>
                    <p className={clsx("text-xl font-bold font-display", isLight ? "text-emerald-600" : "text-emerald-400")}>₹{cashRevenue.toFixed(2)}</p>
                  </div>
                  <div className={clsx("p-4 rounded-2xl border", isLight ? "bg-slate-50 border-slate-200" : "bg-black/20 border-white/5")}>
                    <p className="text-xs text-slate-400 uppercase tracking-wider font-bold mb-1">UPI Collection</p>
                    <p className={clsx("text-xl font-bold font-display", isLight ? "text-blue-600" : "text-blue-400")}>₹{upiRevenue.toFixed(2)}</p>
                  </div>
                  <div className={clsx("p-4 rounded-2xl border", isLight ? "bg-slate-50 border-slate-200" : "bg-black/20 border-white/5")}>
                    <p className="text-xs text-slate-400 uppercase tracking-wider font-bold mb-1">Total Collection</p>
                    <p className={clsx("text-xl font-bold font-display", isLight ? "text-cyan-600" : "text-cyan-400")}>₹{totalRevenue.toFixed(2)}</p>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'patient_details' && (
          <div className="animate-in fade-in zoom-in-95 duration-300">
            <h3 className={clsx("text-xl font-bold mb-2", isLight ? "text-black" : "text-white")}>Patient Details Report</h3>
            <p className={clsx("text-sm mb-6", isLight ? "text-black" : "text-slate-400")}>
              Search for a patient by Name or Mobile Number to view their comprehensive treatment, purchases, and billing history.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              {/* Search Type Choice */}
              <div>
                <label className={clsx("block text-sm font-bold mb-2", isLight ? "text-black" : "text-slate-300")}>Search Option</label>
                <div className="grid grid-cols-2 gap-2">
                  <button 
                    onClick={() => { setSearchType('name'); setSelectedPatient(null); }}
                    className={clsx("py-2.5 rounded-xl text-xs font-bold border transition-all duration-200", 
                      searchType === 'name' 
                        ? (isLight ? "border-cyan-500 bg-cyan-50 text-cyan-700 shadow-sm" : "border-cyan-500/50 bg-cyan-500/10 text-cyan-400") 
                        : (isLight ? "border-slate-200 bg-white text-black hover:bg-slate-50" : "border-white/10 bg-black/20 text-slate-400 hover:bg-white/5")
                    )}
                  >
                    Search by Patient Name
                  </button>
                  <button 
                    onClick={() => { setSearchType('mobile'); setSelectedPatient(null); }}
                    className={clsx("py-2.5 rounded-xl text-xs font-bold border transition-all duration-200", 
                      searchType === 'mobile' 
                        ? (isLight ? "border-cyan-500 bg-cyan-50 text-cyan-700 shadow-sm" : "border-cyan-500/50 bg-cyan-500/10 text-cyan-400") 
                        : (isLight ? "border-slate-200 bg-white text-black hover:bg-slate-50" : "border-white/10 bg-black/20 text-slate-400 hover:bg-white/5")
                    )}
                  >
                    Search by Mobile Number
                  </button>
                </div>
              </div>

              {/* Search Query Input */}
              <div>
                <label className={clsx("block text-sm font-bold mb-2", isLight ? "text-black" : "text-slate-300")}>
                  {searchType === 'name' ? 'Patient Name' : 'Mobile Number'}
                </label>
                <div className="flex gap-4">
                  <div className="relative flex-1">
                    <Search className="absolute left-4 top-3.5 w-4 h-4 text-slate-500" />
                    <input 
                      type="text" 
                      placeholder={searchType === 'name' ? 'Enter patient name to search...' : 'Enter mobile number...'}
                      value={searchQuery}
                      onChange={(e) => { setSearchQuery(e.target.value); setIsPatientSearched(false); }}
                      onKeyDown={(e) => { if (e.key === 'Enter') setIsPatientSearched(true); }}
                      className={clsx("w-full pl-11 pr-4 py-3 text-sm rounded-xl outline-none border font-semibold", 
                        isLight ? "bg-white border-slate-200 text-black focus:border-cyan-500" : "bg-slate-900 border-white/10 text-white focus:border-cyan-500"
                      )}
                    />
                  </div>
                  <button 
                    onClick={() => setIsPatientSearched(true)}
                    className="px-6 py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold transition-colors"
                  >
                    Search
                  </button>
                </div>
              </div>
            </div>

            {/* Results & Selected Patient Area */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Distinct patients list */}
              <div className="lg:col-span-1 border-r border-slate-200/10 pr-0 lg:pr-6">
                <h4 className={clsx("text-xs font-bold uppercase tracking-widest text-cyan-400 mb-3")}>
                  Matching Patients ({filteredPatients.length})
                </h4>
                <div className="max-h-80 overflow-y-auto space-y-2 pr-2">
                  {filteredPatients.map((p, index) => {
                    const isSel = selectedPatient?.patientName.toLowerCase() === p.patientName.toLowerCase() &&
                                  selectedPatient?.mobileNumber === p.mobileNumber;
                    return (
                      <button 
                        key={index}
                        onClick={() => setSelectedPatient(p)}
                        className={clsx("w-full text-left p-3.5 rounded-xl border transition-all flex flex-col gap-1", 
                          isSel 
                            ? "bg-cyan-500/10 border-cyan-500 text-cyan-400 shadow-sm"
                            : (isLight ? "bg-white border-slate-200 text-black hover:border-slate-300" : "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10")
                        )}
                      >
                        <div className="flex items-center gap-2">
                          <User className="w-4 h-4 opacity-60" />
                          <span className="font-bold text-sm">{p.patientName}</span>
                        </div>
                        {p.mobileNumber && <span className="text-xs opacity-60 ml-6 font-mono">{p.mobileNumber}</span>}
                      </button>
                    );
                  })}
                  {filteredPatients.length === 0 && isPatientSearched && (
                    <p className="text-xs text-slate-500 py-4 text-center">No matching patients found.</p>
                  )}
                  {filteredPatients.length === 0 && !isPatientSearched && (
                    <p className="text-xs text-slate-500 py-4 text-center">Enter a query and click search to view patients.</p>
                  )}
                </div>
              </div>

              {/* Selected Patient treatment/bill history list */}
              <div className="lg:col-span-2">
                {selectedPatient ? (() => {
                  const patientHistory = bills.filter(b => 
                    (b.patientName || '').trim().toLowerCase() === (selectedPatient.patientName || '').trim().toLowerCase() &&
                    (b.mobileNumber || '').trim() === (selectedPatient.mobileNumber || '').trim()
                  ).sort((a, b) => {
                    const numA = parseInt((a.billNumber || '').replace(/[^0-9]/g, ''), 10) || 0;
                    const numB = parseInt((b.billNumber || '').replace(/[^0-9]/g, ''), 10) || 0;
                    return numA - numB;
                  });

                  return (
                    <div className="space-y-6">
                      <div className="flex justify-between items-start gap-4 bg-cyan-500/5 p-4 rounded-2xl border border-cyan-500/10">
                        <div>
                          <h4 className={clsx("text-lg font-bold font-display", isLight ? "text-black" : "text-white")}>
                            {selectedPatient.patientName}
                          </h4>
                          <p className="text-xs text-slate-400 mt-1">
                            Mobile Number: {selectedPatient.mobileNumber || 'N/A'} • Age: {selectedPatient.age || 'N/A'} • Gender: {selectedPatient.gender || 'N/A'}
                          </p>
                        </div>
                        <button 
                          onClick={() => downloadPatientHistoryPDF(selectedPatient, patientHistory)}
                          className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-md"
                        >
                          <Download className="w-4 h-4" /> Download PDF
                        </button>
                      </div>

                      <div className="space-y-4">
                        {patientHistory.map((bill, index) => (
                          <div 
                            key={index} 
                            className={clsx("p-5 rounded-2xl border flex flex-col gap-4 transition-all hover:border-white/20", 
                              isLight ? "bg-slate-50 border-slate-200" : "bg-black/20 border-white/5"
                            )}
                          >
                            <div className="flex justify-between items-center border-b border-slate-200/10 pb-3">
                              <span className={clsx("text-sm font-bold tracking-widest uppercase", isLight ? "text-cyan-600" : "text-cyan-400")}>
                                Visit {index + 1}
                              </span>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-y-3 gap-x-6 text-sm mt-2">
                              <div>
                                <span className="text-slate-400 font-medium">Date: </span>
                                <span className={clsx("font-semibold", isLight ? "text-black" : "text-white")}>{format(new Date(bill.createdAt), 'dd MMM yyyy')}</span>
                              </div>
                              <div>
                                <span className="text-slate-400 font-medium">Time: </span>
                                <span className={clsx("font-semibold", isLight ? "text-black" : "text-white")}>{format(new Date(bill.createdAt), 'hh:mm a')}</span>
                              </div>
                              <div>
                                <span className="text-slate-400 font-medium">Doctor Name: </span>
                                <span className={clsx("font-semibold", isLight ? "text-black" : "text-white")}>{bill.doctorName}</span>
                              </div>
                              <div>
                                <span className="text-slate-400 font-medium">Payment Method: </span>
                                <span className={clsx("font-semibold", isLight ? "text-black" : "text-white")}>{bill.paymentMethod}</span>
                              </div>
                              <div>
                                <span className="text-slate-400 font-medium">Amount: </span>
                                <span className={clsx("font-semibold text-cyan-500")}>₹{parseFloat(bill.totalAmount).toFixed(2)}</span>
                              </div>
                            </div>
                            
                            <div className="mt-2 pt-3 border-t border-slate-200/5">
                              <p className="text-slate-400 font-medium text-sm mb-2">Medicine Details & Quantity:</p>
                              <div className="space-y-1.5">
                                {bill.items && bill.items.map((it: any, idx: number) => (
                                  <div key={idx} className="flex justify-between items-center text-sm border-b border-slate-200/5 pb-1 last:border-0">
                                    <span className={clsx("font-medium", isLight ? "text-black" : "text-slate-200")}>• {it.medicineName}</span>
                                    <span className={clsx("font-semibold", isLight ? "text-black" : "text-slate-300")}>Qty: {it.quantity}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })() : (
                  <div className="flex flex-col items-center justify-center py-12 text-center text-slate-500 opacity-60">
                    <User className="w-12 h-12 mb-3" />
                    <p className="text-sm">Please search and select a patient on the left list to view their history.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
