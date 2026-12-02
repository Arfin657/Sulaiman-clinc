import React, { useState, useEffect, useMemo, useCallback, useDeferredValue } from 'react';
import { clsx } from 'clsx';
import { Search, Plus, Trash2, Printer, CheckCircle2, Edit2, FileText, AlertCircle, RefreshCw, X } from 'lucide-react';
import type { Theme, Role } from '../types';
import { getThemeClasses } from '../utils/theme';
import { useRealtimeUpdates } from '../hooks/useRealtimeUpdates';
import { useTheme } from '../context/ThemeContext';
import { getLogoBase64 } from '../utils/pdfHelpers';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format } from 'date-fns';

import { generateSharedBillingPDF } from '../utils/pdfGenerator';

interface BillingViewProps {
  theme: Theme;
  role: Role;
  user: any;
}

export function BillingView({ theme, role, user }: BillingViewProps) {
  const { logoUrl } = useTheme();
  const isLight = theme === 'white';
  const themeStyles = getThemeClasses(theme);

  const [tab, setTab] = useState<'add' | 'edit' | 'delete' | 'generated'>('add');
  const [status, setStatus] = useState<'editing' | 'success'>('editing');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Loaded database state
  const [medicinesList, setMedicinesList] = useState<any[]>([]);

  const isFeeItem = (medId: number) => {
    const med = medicinesList.find(m => m.id === medId);
    if (!med) return false;
    const type = (med.medicineType || '').toLowerCase();
    const name = (med.medicineName || '').toLowerCase();
    return type === 'fees' || 
           type.includes('fee') ||
           name.includes('fee') || 
           name.includes('fees') || 
           name.includes('consultation') || 
           name.includes('charge') || 
           name.includes('charges');
  };
  const [billsList, setBillsList] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // New bill state
  const [patientName, setPatientName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('');
  const [doctorName, setDoctorName] = useState(role === 'doctor' ? (user?.fullName || 'Dr. Sulaiman') : '');
  const [billingDate, setBillingDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [searchMedicine, setSearchMedicine] = useState('');
  const [activeSearchIndex, setActiveSearchIndex] = useState(0);
  const [selectedItems, setSelectedItems] = useState<any[]>([]);
  const [discount, setDiscount] = useState('0'); // Discount %
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'UPI' | 'Mixed' | ''>('');
  const [amountPaid, setAmountPaid] = useState(''); // For Cash
  const [cashAmount, setCashAmount] = useState(''); // For Mixed
  const [upiAmount, setUpiAmount] = useState('');   // For Mixed
  const [latestCreatedBill, setLatestCreatedBill] = useState<any>(null);

  // Editing bill state
  const [selectedBillToEdit, setSelectedBillToEdit] = useState<any | null>(null);
  const [editingItems, setEditingItems] = useState<any[]>([]);
  const [searchBillQuery, setSearchBillQuery] = useState('');
  const [editBillDate, setEditBillDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [searchDeleteQuery, setSearchDeleteQuery] = useState('');
  const [deleteBillDate, setDeleteBillDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);

  const [selectedPatientBill, setSelectedPatientBill] = useState<any | null>(null);

  const inputClass = clsx(
    "w-full rounded-xl px-4 py-2.5 text-sm focus:outline-none transition-colors border",
    isLight ? "bg-white/80 border-slate-200 text-black placeholder:text-slate-400 focus:border-cyan-500/50" 
            : "bg-slate-900/50 border-white/10 text-white placeholder:text-slate-600 focus:border-cyan-500/50"
  );
  
  const labelClass = clsx("block text-[10px] font-bold uppercase tracking-wider mb-2 ml-1", 
    isLight ? "text-black" : "text-slate-400"
  );

  // Fetch initial synchronized data from server
  const fetchData = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [medsRes, billsRes] = await Promise.all([
        fetch('/api/medicines'),
        fetch('/api/billing')
      ]);
      
      if (!medsRes.ok || !billsRes.ok) {
        throw new Error("Unable to retrieve synchronized data.");
      }

      const medsData = await medsRes.json();
      const billsData = await billsRes.json();

      setMedicinesList(medsData);
      setBillsList(billsData);
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to load database state.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Supabase Realtime synchronization
  useRealtimeUpdates(['medicines', 'bills'], () => {
    Promise.all([
      fetch('/api/medicines'),
      fetch('/api/billing')
    ])
    .then(async ([medsRes, billsRes]) => {
       if (medsRes.ok) setMedicinesList(await medsRes.json());
       if (billsRes.ok) setBillsList(await billsRes.json());
    })
    .catch(() => {});
  });

  const handleSelectItem = (med: any) => {
    const isFee = isFeeItem(med.id);
    // Check if stock is 0
    if (!isFee && med.stockQuantity <= 0) {
      setErrorMessage("Insufficient stock available"); setTimeout(() => setErrorMessage(null), 3000);
      return;
    }

    // Check if already in list
    const exists = selectedItems.find(item => item.medicineId === med.id);
    if (exists) {
      if (!isFee && exists.quantity >= med.stockQuantity) {
        setErrorMessage("Insufficient stock available"); setTimeout(() => setErrorMessage(null), 3000);
        return;
      }
      setSelectedItems(prev => prev.map(item => 
        item.medicineId === med.id ? { ...item, quantity: item.quantity + 1, amount: (item.quantity + 1) * parseFloat(item.unitPrice) } : item
      ));
    } else {
      setSelectedItems(prev => [
        ...prev, 
        {
          medicineId: med.id,
          medicineName: med.medicineName,
          quantity: 1,
          unitPrice: med.mrpPrice,
          amount: parseFloat(med.mrpPrice)
        }
      ]);
    }
  };

  const handleUpdateQuantity = (medId: number, qtyString: string, maxStock: number) => {
    const isFee = isFeeItem(medId);
    if (qtyString === '') {
      setSelectedItems(prev => prev.map(item => 
        item.medicineId === medId ? { ...item, quantity: '', amount: 0 } : item
      ));
      return;
    }
    const qty = parseInt(qtyString, 10);
    if (isNaN(qty)) return;
    
    if (!isFee && qty > maxStock) {
      setErrorMessage("Insufficient Stock Available"); setTimeout(() => setErrorMessage(null), 3000);
      return;
    }
    setSelectedItems(prev => prev.map(item => 
      item.medicineId === medId ? { ...item, quantity: qty, amount: qty * parseFloat(item.unitPrice) } : item
    ));
  };

  const handleRemoveItem = (medId: number) => {
    setSelectedItems(prev => prev.filter(item => item.medicineId !== medId));
  };

  const hasTabletItems = selectedItems.some(item => {
    const med = medicinesList.find(m => m.id === item.medicineId);
    return med && med.medicineType === 'Tablet';
  });

  const compiledSubtotal = selectedItems.reduce((acc, current) => acc + current.amount, 0);
  const compiledTabletSubtotal = selectedItems
    .filter(item => medicinesList.find(m => m.id === item.medicineId)?.medicineType === 'Tablet')
    .reduce((acc, current) => acc + current.amount, 0);
  const compiledDiscountAmount = hasTabletItems ? (compiledTabletSubtotal * (parseFloat(discount) || 0)) / 100 : 0;
  const compiledTotal = Math.max(0, compiledSubtotal - compiledDiscountAmount);

  const handleFormReset = () => {
    setPatientName('');
    setMobileNumber('');
    setAge('');
    setGender('');
    if (role !== 'doctor') {
      setDoctorName('');
    }
    setSelectedItems([]);
    setDiscount('0');
    setPaymentMethod('');
    setAmountPaid('');
    setCashAmount('');
    setUpiAmount('');
    setLatestCreatedBill(null);
  };

  const generateInvoicePDF = async (bill: any) => {
    try {
      await generateSharedBillingPDF(bill, logoUrl);
    } catch (e) {
      setErrorMessage("PDF generation failed. Please check browser settings or try again.");
      setTimeout(() => setErrorMessage(null), 3000);
    }
  };

  const handleSubmitBill = async () => {
    if (isSubmitting) return;
    if (!patientName.trim()) {
      setErrorMessage("Please specify Patient Name."); setTimeout(() => setErrorMessage(null), 3000);
      return;
    }
    if (!paymentMethod) {
      setErrorMessage("Please select a Payment Method (Cash or UPI)."); setTimeout(() => setErrorMessage(null), 3000);
      return;
    }
    if (selectedItems.length === 0) {
      setErrorMessage("Please add at least one medicine item to bill."); setTimeout(() => setErrorMessage(null), 3000);
      return;
    }
    const invalidQty = selectedItems.find(item => !item.quantity || item.quantity <= 0);
    if (invalidQty) {
      setErrorMessage("Please enter a valid quantity for all items."); setTimeout(() => setErrorMessage(null), 3000);
      return;
    }

    const calcBalance = paymentMethod === 'Cash' ? (compiledTotal - (parseFloat(amountPaid) || 0)) : 0;

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientName,
          mobileNumber,
          age: age ? parseInt(age, 10) : null,
          gender,
          doctorName: doctorName || 'Dr. Sulaiman',
          billingDate: billingDate || format(new Date(), 'yyyy-MM-dd'),
          totalAmount: compiledTotal.toFixed(2),
          discount: parseFloat(discount) || 0, // This is percentage
          amountPaid: parseFloat(amountPaid) || 0,
          balanceAmount: calcBalance,
          cashAmount: parseFloat(cashAmount) || 0,
          upiAmount: parseFloat(upiAmount) || 0,
          paymentMethod,
          items: selectedItems,
          createdBy: user?.id, createdByName: user?.fullName, createdByRole: user?.role,
          role
        })
      });

      if (!response.ok) {
        throw new Error("Could not submit bill securely.");
      }

      const freshBill = await response.json();
      setLatestCreatedBill({
        ...freshBill,
        items: selectedItems
      });
      setStatus('success');
      
      // Refresh local states
      handleFormReset();
      await fetchData();
    } catch (err: any) {
      setErrorMessage("Something went wrong. Please try again."); setTimeout(() => setErrorMessage(null), 3000);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTriggerPrint = () => {
    if (latestCreatedBill) {
      generateInvoicePDF(latestCreatedBill);
    } else {
      window.print();
    }
  };

  // --- EDITING SYSTEM DRIVERS ---
  const handleSelectToEdit = (bill: any) => {
    setSelectedBillToEdit(bill);
    setEditingItems(bill.items || []);
  };

  const handleSaveEditedBill = async () => {
    if (!selectedBillToEdit) return;
    if (isSubmitting) return;
    
    const invalidQty = editingItems.find(item => !item.quantity || item.quantity <= 0);
    if (invalidQty) {
      setErrorMessage("Please enter a valid quantity for all items."); setTimeout(() => setErrorMessage(null), 3000);
      return;
    }

    const sub = editingItems.reduce((sum, i) => sum + (i.amount || 0), 0);
    const hasTablet = editingItems.some(item => {
      const med = medicinesList.find(m => m.id === item.medicineId);
      return med && med.medicineType === 'Tablet';
    });
    const tabletSub = editingItems
      .filter(item => medicinesList.find(m => m.id === item.medicineId)?.medicineType === 'Tablet')
      .reduce((sum, i) => sum + (i.amount || 0), 0);
    const disc = parseFloat(selectedBillToEdit.discount) || 0;
    const discAmount = hasTablet ? (tabletSub * disc) / 100 : 0;
    const tot = Math.max(0, sub - discAmount);
    
    const calcBal = selectedBillToEdit.paymentMethod === 'Cash' ? (tot - (parseFloat(selectedBillToEdit.amountPaid) || 0)) : 0;

    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/billing/${selectedBillToEdit.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientName: selectedBillToEdit.patientName,
          mobileNumber: selectedBillToEdit.mobileNumber,
          age: selectedBillToEdit.age,
          gender: selectedBillToEdit.gender,
          doctorName: selectedBillToEdit.doctorName,
          totalAmount: tot.toFixed(2),
          discount: disc, // percentage
          amountPaid: parseFloat(selectedBillToEdit.amountPaid) || 0,
          balanceAmount: calcBal,
          cashAmount: parseFloat(selectedBillToEdit.cashAmount) || 0,
          upiAmount: parseFloat(selectedBillToEdit.upiAmount) || 0,
          paymentMethod: selectedBillToEdit.paymentMethod,
          items: editingItems,
          performerId: user?.id,
          performerRole: role,
          createdAt: selectedBillToEdit.createdAt
        })
      });

      if (!response.ok) {
        throw new Error("Unable to save edits.");
      }

      setErrorMessage("Bill action successful."); setTimeout(() => setErrorMessage(null), 3000);
      setSelectedBillToEdit(null);
      await fetchData();
    } catch (err: any) {
      setErrorMessage("Something went wrong. Please try again."); setTimeout(() => setErrorMessage(null), 3000);
    }
  };

  // --- DELETION SYSTEM DRIVERS ---
  const handleDeleteBill = async (billId: number) => {
    try {
      const response = await fetch(`/api/billing/${billId}?performerId=${user?.id || ''}&performerRole=${role || ''}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error("Could not execute deletion request.");
      }

      setErrorMessage("Bill action successful."); setTimeout(() => setErrorMessage(null), 3000);
      setConfirmDelete(null);
      await fetchData();
    } catch (err: any) {
      setErrorMessage("Something went wrong. Please try again."); setTimeout(() => setErrorMessage(null), 3000);
    }
  };

  // Search filter pipelines
  const filteredMedicines = useMemo(() => medicinesList.filter(m => 
    m.medicineName && m.medicineName.toLowerCase().includes((searchMedicine || '').toLowerCase())
  ), [medicinesList, searchMedicine]);

  const filteredBillsToEdit = useMemo(() => billsList.filter(b => {
    const searchMatch = (b.billNumber || '').toLowerCase().includes((searchBillQuery || '').toLowerCase()) ||
      (b.patientName || '').toLowerCase().includes((searchBillQuery || '').toLowerCase());
    
    if (!editBillDate) return searchMatch;
    
    const billDate = format(new Date(b.createdAt), 'yyyy-MM-dd');
    return searchMatch && billDate === editBillDate;
  }), [billsList, searchBillQuery, editBillDate]);

  const filteredBillsToDelete = useMemo(() => billsList.filter(b => {
    const searchMatch = (b.billNumber || '').toLowerCase().includes((searchDeleteQuery || '').toLowerCase()) ||
      (b.patientName || '').toLowerCase().includes((searchDeleteQuery || '').toLowerCase());
    
    if (!deleteBillDate) return searchMatch;
    
    const billDate = format(new Date(b.createdAt), 'yyyy-MM-dd');
    return searchMatch && billDate === deleteBillDate;
  }), [billsList, searchDeleteQuery, deleteBillDate]);

  return (
    <div className="flex flex-col gap-6 lg:gap-8 h-full">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className={clsx("text-3xl font-display font-bold tracking-tight", isLight ? "text-black" : "text-white")}>Billing Management</h2>
          <p className={clsx("text-sm mt-1", isLight ? "text-black" : "text-slate-400")}>Create, edit, delete and synchronize dynamic invoices</p>
        </div>
        
        <div className="flex items-center gap-4">
          <button 
            onClick={fetchData}
            title="Force synchronization"
            className={clsx("p-2 rounded-xl border transition-colors", 
              isLight ? "border-slate-200 text-black hover:bg-slate-100" : "border-white/10 text-slate-300 hover:bg-white/5"
            )}
          >
            <RefreshCw className={clsx("w-4 h-4", isLoading && "animate-spin")} />
          </button>

          <div className={clsx("flex p-1 rounded-xl border", isLight ? "bg-slate-100/80 border-slate-200" : "bg-black/20 border-white/5")}>
            <button 
              onClick={() => { setTab('add'); setStatus('editing'); }}
              className={clsx("px-4 py-2 rounded-lg text-sm font-bold transition-all", 
                tab === 'add' ? (isLight ? "bg-white shadow-sm text-cyan-600" : "bg-white/10 text-cyan-400") : (isLight ? "text-black hover:text-black" : "text-slate-400 hover:text-white")
              )}
            >
              Add Bill
            </button>
            {role !== 'nurse' && (
              <>
                <button 
                  onClick={() => setTab('edit')}
                  className={clsx("px-4 py-2 rounded-lg text-sm font-bold transition-all", 
                    tab === 'edit' ? (isLight ? "bg-white shadow-sm text-cyan-600" : "bg-white/10 text-cyan-400") : (isLight ? "text-black hover:text-black" : "text-slate-400 hover:text-white")
                  )}
                >
                  Edit Bill
                </button>
              </>
            )}
            {(role === 'admin' || role === 'doctor') && (
              <button 
                onClick={() => setTab('delete')}
                className={clsx("px-4 py-2 rounded-lg text-sm font-bold transition-all", 
                  tab === 'delete' ? (isLight ? "bg-white shadow-sm text-rose-600" : "bg-white/10 text-rose-400") : (isLight ? "text-black hover:text-black" : "text-slate-400 hover:text-white")
                )}
              >
                Delete Bill
              </button>
            )}
            <button 
              onClick={() => setTab('generated')}
              className={clsx("px-4 py-2 rounded-lg text-sm font-bold transition-all", 
                tab === 'generated' ? (isLight ? "bg-white shadow-sm text-cyan-600" : "bg-white/10 text-cyan-400") : (isLight ? "text-black hover:text-black" : "text-slate-400 hover:text-white")
              )}
            >
              Generated Bills
            </button>
          </div>
        </div>
      </div>

      {isLoading && (
        <div className="py-12 text-center text-sm font-medium text-slate-400">
          Syncing with Sulaiman central database...
        </div>
      )}

      {errorMessage && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 animate-bounce flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button 
            onClick={() => fetchData()}
            className="px-3 py-1.5 bg-red-500 hover:bg-red-600 active:scale-95 text-white font-semibold rounded-lg text-xs transition-all flex-shrink-0 shadow-sm shadow-red-500/20"
          >
            Retry Sync
          </button>
        </div>
      )}

      {!isLoading && !errorMessage && (
        <>
          {tab === 'add' && (
            <>
              {status === 'success' && latestCreatedBill ? (
                <div className="flex flex-col items-center justify-center py-6 max-w-lg mx-auto text-center animate-in fade-in zoom-in duration-500">
                  <div className={clsx("w-20 h-20 rounded-full flex items-center justify-center mb-6 shadow-2xl", 
                    isLight ? "bg-emerald-100 text-emerald-500" : "bg-emerald-500/20 text-emerald-400"
                  )}>
                    <CheckCircle2 className="w-10 h-10" />
                  </div>
                  <h2 className={clsx("text-3xl font-display font-bold tracking-tight mb-6", isLight ? "text-black" : "text-white")}>Bill generated successfully.</h2>
                  
                  <div className={clsx("w-full p-6 rounded-2xl border text-left mb-8 shadow-md", isLight ? "bg-white border-slate-200" : "bg-slate-900 border-white/10")}>
                    <div className="flex justify-between items-start border-b pb-4 mb-4 border-slate-200/20">
                      <div>
                        <h3 className={clsx("font-display font-bold text-lg", isLight ? "text-black" : "text-white")}>Sulaiman Clinic</h3>
                        <p className={clsx("text-xs mt-1", isLight ? "text-black" : "text-slate-400")}>Invoice No: {latestCreatedBill.billNumber}</p>
                      </div>
                      <div className={clsx("text-right text-xs", isLight ? "text-black" : "text-slate-400")}>
                        <p>{format(new Date(latestCreatedBill.createdAt), 'dd-MM-yyyy')}</p>
                        <p>{format(new Date(latestCreatedBill.createdAt), 'hh:mm a')}</p>
                        <p className="mt-1">{latestCreatedBill.doctorName}</p>
                        {latestCreatedBill.createdByRole === 'nurse' && (
                          <p className="mt-1 font-semibold text-cyan-500">Nurse: {latestCreatedBill.createdByName || 'Unknown'}</p>
                        )}
                      </div>
                    </div>
                    
                    <div className="mb-4">
                      <p className={clsx("text-sm font-semibold mb-1", isLight ? "text-black" : "text-white")}>Patient Name: {latestCreatedBill.patientName}</p>
                      {latestCreatedBill.mobileNumber && <p className={clsx("text-xs", isLight ? "text-black" : "text-slate-400")}>{latestCreatedBill.mobileNumber}</p>}
                    </div>
                    
                    <div className="space-y-2 mb-4 border-b pb-4 border-slate-200/15">
                      {latestCreatedBill.items && latestCreatedBill.items.map((i: any, index: number) => (
                        <div key={index} className="flex justify-between text-sm">
                          <span className={isLight ? "text-black" : "text-slate-400"}>{i.medicineName} × {i.quantity}</span>
                          <span className={clsx("font-medium", isLight ? "text-black" : "text-white")}>₹{i.amount.toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                    
                    <div>
                      {latestCreatedBill.items && latestCreatedBill.items.some((i: any) => medicinesList.find(m => m.id === i.medicineId)?.medicineType === 'Tablet') && parseFloat(latestCreatedBill.discount || '0') > 0 && (
                        <div className="flex justify-between items-center mb-1 text-sm text-emerald-500">
                          <span className="font-medium">Discount ({parseFloat(latestCreatedBill.discount).toFixed(2)}%)</span>
                          <span className="font-bold">-₹{(latestCreatedBill.items.filter((i: any) => medicinesList.find(m => m.id === i.medicineId)?.medicineType === 'Tablet').reduce((sum: number, i: any) => sum + parseFloat(i.amount), 0) * (parseFloat(latestCreatedBill.discount || '0') / 100)).toFixed(2)}</span>
                        </div>
                      )}
                      <div className="flex justify-between items-center mt-2">
                        <span className={clsx("font-bold", isLight ? "text-black" : "text-white")}>Total Amount</span>
                        <span className={clsx("text-2xl font-bold text-cyan-500 font-display")}>₹{parseFloat(latestCreatedBill.totalAmount).toFixed(2)}</span>
                      </div>
                      <div className="mt-3 text-right">
                        <span className="text-[10px] font-bold tracking-widest uppercase bg-cyan-500/10 text-cyan-500 border border-cyan-500/20 px-2 py-0.5 rounded-md">Paid via {latestCreatedBill.paymentMethod}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-4">
                    <button onClick={handleTriggerPrint} className={clsx("px-8 py-3.5 rounded-xl font-bold flex items-center gap-2 shadow-lg transition-all duration-300 active:scale-95", 
                      themeStyles.primaryBg + " shadow-md"
                    )}>
                      <Printer className="w-5 h-5" /> Print Bill
                    </button>
                    <button onClick={() => setStatus('editing')} className={clsx("px-8 py-3.5 rounded-xl font-bold transition-colors", 
                      isLight ? "bg-slate-100 hover:bg-slate-200 text-black" : "bg-white/10 hover:bg-white/20 text-white"
                    )}>
                      Create New Bill
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
                  <div className={clsx("lg:col-span-2 flex flex-col gap-6 p-6 rounded-3xl border backdrop-blur-xl", 
                    isLight ? "bg-white border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
                  )}>
                    {/* Patient Details */}
                    <div>
                      <h3 className={clsx("text-sm font-bold uppercase tracking-widest mb-4", isLight ? "text-black" : "text-white")}>Patient Details</h3>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <label className={labelClass}>Patient Name</label>
                          <input 
                            type="text" 
                            placeholder="Enter patient name" 
                            value={patientName}
                            onChange={(e) => setPatientName(e.target.value)}
                            className={inputClass} 
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Mobile Number</label>
                          <input 
                            type="tel" 
                            placeholder="e.g. +91 9876543210" 
                            value={mobileNumber}
                            onChange={(e) => setMobileNumber(e.target.value)}
                            className={inputClass} 
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Doctor Name</label>
                          {role === 'doctor' ? (
                            <input 
                              type="text"
                              value={doctorName}
                              readOnly
                              className={clsx(inputClass, "opacity-70 cursor-not-allowed")}
                            />
                          ) : (
                            <select 
                              value={doctorName}
                              onChange={(e) => setDoctorName(e.target.value)}
                              className={inputClass}
                            >
                              <option value="">Select Doctor</option>
                              <option value="Dr. M. Shahul Hameed Badhusa">Dr. M. Shahul Hameed Badhusa</option>
                              <option value="Dr. S. Rajathy Fathima">Dr. S. Rajathy Fathima</option>
                            </select>
                          )}
                        </div>

                        <div>
                          <label className={labelClass}>Age</label>
                          <input 
                            type="number" 
                            placeholder="Enter age" 
                            value={age}
                            onChange={(e) => setAge(e.target.value)}
                            className={inputClass} 
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Gender</label>
                          <select 
                            value={gender}
                            onChange={(e) => setGender(e.target.value)}
                            className={inputClass}
                          >
                            <option value="">Select Gender</option>
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                            <option value="Other">Other</option>
                          </select>
                        </div>
                        <div>
                          <label className={labelClass}>Billing Date</label>
                          <input 
                            type="date" 
                            value={billingDate}
                            onChange={(e) => setBillingDate(e.target.value)}
                            className={inputClass} 
                          />
                        </div>
                      </div>
                    </div>
                    
                    <div className="h-px w-full bg-white/5" />

                    {/* Medicine Selection Search */}
                    <div>
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-4">
                        <h3 className={clsx("text-sm font-bold uppercase tracking-widest", isLight ? "text-black" : "text-white")}>All Medicines Inventory Search</h3>
                        <div className="relative max-w-sm w-full">
                          <Search className={clsx("absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4", isLight ? "text-slate-400" : "text-black")} />
                          <input 
                            type="text" 
                            placeholder="Type to filter central inventory..." 
                            value={searchMedicine}
                            onChange={(e) => {
                              setSearchMedicine(e.target.value);
                              setActiveSearchIndex(0);
                            }}
                            onKeyDown={(e) => {
                              if (!searchMedicine || filteredMedicines.length === 0) return;
                              if (e.key === 'ArrowDown') {
                                e.preventDefault();
                                setActiveSearchIndex(prev => Math.min(filteredMedicines.length - 1, prev + 1));
                              } else if (e.key === 'ArrowUp') {
                                e.preventDefault();
                                setActiveSearchIndex(prev => Math.max(0, prev - 1));
                              } else if (e.key === 'Enter') {
                                e.preventDefault();
                                const activeMed = filteredMedicines[activeSearchIndex];
                                if (activeMed) {
                                  handleSelectItem(activeMed);
                                  setSearchMedicine('');
                                  setActiveSearchIndex(0);
                                }
                              }
                            }}
                            className={clsx(inputClass, "pl-10")} 
                          />
                        </div>
                      </div>

                      {searchMedicine && (
                        <div className={clsx("border rounded-2xl overflow-y-auto max-h-48 mb-6", isLight ? "bg-white border-slate-200" : "bg-slate-900 border-white/10")}>
                          <div className="p-2 space-y-1">
                            {filteredMedicines.length === 0 ? (
                              <p className="text-xs p-3 text-slate-500 text-center">Medicine not available</p>
                            ) : (
                              filteredMedicines.map((m, index) => {
                                const isFee = (m.medicineType || '').toLowerCase() === 'fees' || 
                                              (m.medicineName || '').toLowerCase().includes('fee') || 
                                              (m.medicineName || '').toLowerCase().includes('fees') || 
                                              (m.medicineName || '').toLowerCase().includes('consultation') || 
                                              (m.medicineName || '').toLowerCase().includes('charge') || 
                                              (m.medicineName || '').toLowerCase().includes('charges');
                                return (
                                  <div 
                                    key={m.id} 
                                    onClick={() => { handleSelectItem(m); setSearchMedicine(''); }}
                                    className={clsx("p-2.5 rounded-lg text-xs flex justify-between items-center cursor-pointer transition-all border", 
                                      isLight 
                                        ? (index === activeSearchIndex ? "bg-cyan-50/80 border-cyan-300 text-black shadow-sm translate-x-1" : "hover:bg-slate-100 text-black border-transparent") 
                                        : (index === activeSearchIndex ? "bg-cyan-500/20 border-cyan-500/40 text-white shadow-sm translate-x-1" : "hover:bg-white/5 text-slate-300 border-transparent")
                                    )}
                                  >
                                    <div>
                                      <span className="font-bold block">{m.medicineName}</span>
                                      {!isFee && (
                                        <span className="opacity-70">Expiry: {m.expiryDate ? new Date(m.expiryDate).toLocaleDateString() : 'N/A'}</span>
                                      )}
                                    </div>
                                    <div className="flex items-center gap-3">
                                      {!isFee && (
                                        <span className={clsx("font-bold px-2 py-0.5 rounded", m.stockQuantity < 10 ? "bg-red-500/20 text-red-400" : "bg-emerald-500/20 text-emerald-400")}>
                                          Stock: {m.stockQuantity}
                                        </span>
                                      )}
                                      <span className="text-cyan-400 font-bold">₹{parseFloat(m.mrpPrice).toFixed(2)}</span>
                                      <span className="p-1 rounded-md bg-cyan-500/10 text-cyan-500"><Plus className="w-3 h-3" /></span>
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        </div>
                      )}
                      
                      <div className="overflow-x-auto border rounded-2xl border-white/10">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className={clsx("text-[10px] uppercase tracking-widest border-b bg-black/20", isLight ? "text-black border-slate-200 bg-slate-50" : "text-slate-400 border-white/10")}>
                              <th className="p-3 font-semibold">Medicine Name</th>
                              <th className="p-3 font-semibold text-center w-28">Quantity</th>
                              <th className="p-3 font-semibold text-right">Unit Price</th>
                              <th className="p-3 font-semibold text-right">Amount</th>
                              <th className="p-3 font-semibold text-center w-12"></th>
                            </tr>
                          </thead>
                          <tbody className={clsx("text-sm", isLight ? "text-black" : "text-slate-300")}>
                            {selectedItems.length === 0 ? (
                              <tr>
                                <td colSpan={5} className="p-8 text-center text-xs text-slate-500">
                                  No medicines added yet. Use the search field above to query inventory.
                                </td>
                              </tr>
                            ) : (
                              selectedItems.map((item) => {
                                const matchedInv = medicinesList.find(m => m.id === item.medicineId) || { stockQuantity: 9999 };
                                return (
                                  <tr key={item.medicineId} className={clsx("border-b last:border-0", isLight ? "border-slate-100" : "border-white/5")}>
                                    <td className="p-3 font-medium">
                                      {item.medicineName}
                                    </td>
                                    <td className="p-3">
                                      <input 
                                        type="number" 
                                        min="1"
                                        max={matchedInv.stockQuantity}
                                        value={item.quantity} 
                                        onChange={(e) => handleUpdateQuantity(item.medicineId, e.target.value, matchedInv.stockQuantity)}
                                        className={clsx(inputClass, "p-1.5 text-center")} 
                                        autoComplete="off"
                                      />
                                    </td>
                                    <td className="p-3 text-right">₹{parseFloat(item.unitPrice).toFixed(2)}</td>
                                    <td className="p-3 text-right font-bold">₹{item.amount.toFixed(2)}</td>
                                    <td className="p-3 text-center">
                                      <button 
                                        onClick={() => handleRemoveItem(item.medicineId)}
                                        className={clsx("p-1.5 rounded-lg transition-colors", isLight ? "text-rose-500 hover:bg-rose-100" : "text-rose-400 hover:bg-rose-500/20")}
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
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

                  {/* Right hand Invoice Summary panel */}
                  <div className={clsx("p-6 rounded-3xl border backdrop-blur-xl h-fit", 
                    isLight ? "bg-white border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
                  )}>
                    <h3 className={clsx("text-sm font-bold uppercase tracking-widest mb-6", isLight ? "text-black" : "text-white")}>Invoice Summary</h3>
                    
                    <div className="space-y-4 mb-6 border-b pb-4 border-slate-200/50 dark:border-white/10">
                      <div className="flex justify-between items-center text-sm">
                        <span className={isLight ? "text-black" : "text-slate-400"}>Subtotal</span>
                        <span className="font-bold">₹{compiledSubtotal.toFixed(2)}</span>
                      </div>
                      
                      {hasTabletItems && (
                        <>
                          {(role?.toLowerCase() === 'admin' || role === 'Admin') ? (
                            <div className="flex justify-between items-center text-sm group">
                              <span className={isLight ? "text-black" : "text-slate-400"}>Discount (%)</span>
                              <input 
                                type="number" 
                                min="0"
                                max="100"
                                value={discount} 
                                onChange={(e) => setDiscount(e.target.value)}
                                className={clsx(inputClass, "w-24 p-1.5 text-right")} 
                              />
                            </div>
                          ) : (
                            discount && parseFloat(discount) > 0 ? (
                              <div className="flex justify-between items-center text-sm group">
                                <span className={isLight ? "text-black" : "text-slate-400"}>Discount (%)</span>
                                <span className="font-bold">{parseFloat(discount).toFixed(2)}%</span>
                              </div>
                            ) : null
                          )}
                          
                          {(parseFloat(discount) > 0) && (
                            <div className="flex justify-between items-center text-sm group mt-2 text-emerald-500">
                              <span className="font-medium">Discount Amount</span>
                              <span className="font-bold">-₹{compiledDiscountAmount.toFixed(2)}</span>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                    
                    <div className="flex justify-between items-end mb-6">
                      <span className="text-sm font-bold uppercase tracking-widest text-slate-500">Total Amount</span>
                      <span className={clsx("text-3xl font-bold font-display tracking-tight", themeStyles.primaryText)}>₹{compiledTotal.toFixed(2)}</span>
                    </div>

                    <div className="space-y-3 mb-8">
                      <label className={labelClass}>Payment Method</label>
                      <div className="grid grid-cols-3 gap-3">
                        <button 
                          onClick={() => setPaymentMethod('Cash')}
                          className={clsx("py-2.5 rounded-xl text-sm font-bold border transition-all duration-200", 
                            paymentMethod === 'Cash' 
                              ? (isLight ? "border-cyan-500 bg-cyan-50 text-cyan-700 shadow-sm" : "border-cyan-500/50 bg-cyan-500/10 text-cyan-400") 
                              : (isLight ? "border-slate-200 bg-white text-black hover:bg-slate-50" : "border-white/10 bg-black/20 text-slate-400 hover:bg-white/5")
                          )}
                        >
                          Cash
                        </button>
                        <button 
                          onClick={() => setPaymentMethod('UPI')}
                          className={clsx("py-2.5 rounded-xl text-sm font-bold border transition-all duration-200", 
                            paymentMethod === 'UPI' 
                              ? (isLight ? "border-cyan-500 bg-cyan-50 text-cyan-700 shadow-sm" : "border-cyan-500/50 bg-cyan-500/10 text-cyan-400") 
                              : (isLight ? "border-slate-200 bg-white text-black hover:bg-slate-50" : "border-white/10 bg-black/20 text-slate-400 hover:bg-white/5")
                          )}
                        >
                          UPI
                        </button>
                        <button 
                          onClick={() => setPaymentMethod('Mixed')}
                          className={clsx("py-2.5 rounded-xl text-sm font-bold border transition-all duration-200", 
                            paymentMethod === 'Mixed' 
                              ? (isLight ? "border-cyan-500 bg-cyan-50 text-cyan-700 shadow-sm" : "border-cyan-500/50 bg-cyan-500/10 text-cyan-400") 
                              : (isLight ? "border-slate-200 bg-white text-black hover:bg-slate-50" : "border-white/10 bg-black/20 text-slate-400 hover:bg-white/5")
                          )}
                        >
                          Mixed
                        </button>
                      </div>
                      
                      {paymentMethod === 'Cash' && (
                        <div className="mt-4 animate-in fade-in slide-in-from-top-2 duration-300">
                          <label className={labelClass}>Amount Paid By Patient (Cash)</label>
                          <input 
                            type="number" 
                            min="0"
                            placeholder="Enter amount given"
                            value={amountPaid} 
                            onChange={(e) => setAmountPaid(e.target.value)}
                            className={inputClass} 
                          />
                          <div className="mt-2 text-right">
                            <span className={clsx("text-xs font-bold", isLight ? "text-black" : "text-slate-400")}>
                              Balance to Return: <span className={clsx("text-sm", themeStyles.primaryText)}>₹{(parseFloat(amountPaid) - compiledTotal) > 0 ? (parseFloat(amountPaid) - compiledTotal).toFixed(2) : '0.00'}</span>
                            </span>
                          </div>
                        </div>
                      )}
                      
                      {paymentMethod === 'Mixed' && (
                        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-2 duration-300">
                          <div>
                            <label className={labelClass}>Cash Amount</label>
                            <input 
                              type="number" 
                              min="0"
                              placeholder="Cash"
                              value={cashAmount} 
                              onChange={(e) => setCashAmount(e.target.value)}
                              className={inputClass} 
                            />
                          </div>
                          <div>
                            <label className={labelClass}>UPI Amount</label>
                            <input 
                              type="number" 
                              min="0"
                              placeholder="UPI"
                              value={upiAmount} 
                              onChange={(e) => setUpiAmount(e.target.value)}
                              className={inputClass} 
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col gap-3">
                      <button 
                        onClick={handleSubmitBill}
                        disabled={isSubmitting}
                        className={clsx("w-full py-4 rounded-xl font-bold shadow-lg transition-transform hover:scale-105 active:scale-95 flex justify-center items-center gap-2", 
                          themeStyles.primaryBg + " shadow-md",
                          isSubmitting && "opacity-50 cursor-not-allowed"
                        )}
                      >
                        {isSubmitting ? 'Saving...' : 'Submit & Sync'}
                      </button>
                      <button 
                        onClick={handleFormReset}
                        disabled={isSubmitting}
                        className={clsx("w-full py-4 rounded-xl font-bold transition-colors", 
                          isLight ? "bg-slate-100 hover:bg-slate-200 text-black" : "bg-white/5 hover:bg-white/10 text-white",
                          isSubmitting && "opacity-50 cursor-not-allowed"
                        )}
                      >
                        Reset Form
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {tab === 'edit' && (
            <div className="flex flex-col gap-6">
              {selectedBillToEdit ? (
                // Selected bill edit console
                <div className={clsx("p-6 rounded-3xl border backdrop-blur-xl max-w-4xl mx-auto w-full", 
                  isLight ? "bg-white border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
                )}>
                  <div className="flex justify-between items-center border-b pb-4 mb-6 border-white/10">
                    <div>
                      <h3 className={clsx("text-lg font-bold font-display", isLight ? "text-black" : "text-white")}>Editing Bill details: {selectedBillToEdit.billNumber}</h3>
                      <p className="text-xs text-slate-500">Inventory stocks will recount properly upon save.</p>
                    </div>
                    <button onClick={() => setSelectedBillToEdit(null)} className="text-xs text-slate-400 hover:text-white underline">Cancel</button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    <div>
                      <label className={labelClass}>Patient Name</label>
                      <input 
                        type="text" 
                        value={selectedBillToEdit.patientName} 
                        onChange={(e) => setSelectedBillToEdit({ ...selectedBillToEdit, patientName: e.target.value })}
                        className={inputClass} 
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Mobile Number</label>
                      <input 
                        type="tel" 
                        value={selectedBillToEdit.mobileNumber} 
                        onChange={(e) => setSelectedBillToEdit({ ...selectedBillToEdit, mobileNumber: e.target.value })}
                        className={inputClass} 
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Referring Doctor</label>
                      {role === 'doctor' ? (
                        <input 
                          type="text"
                          value={selectedBillToEdit.doctorName}
                          readOnly
                          className={clsx(inputClass, "opacity-70 cursor-not-allowed")}
                        />
                      ) : (
                        <select 
                          value={selectedBillToEdit.doctorName} 
                          onChange={(e) => setSelectedBillToEdit({ ...selectedBillToEdit, doctorName: e.target.value })}
                          className={inputClass} 
                        >
                          <option value="">Select Doctor</option>
                          <option value="Dr. M. Shahul Hameed Badhusa">Dr. M. Shahul Hameed Badhusa</option>
                          <option value="Dr. S. Rajathy Fathima">Dr. S. Rajathy Fathima</option>
                        </select>
                      )}
                    </div>
                    <div>
                      <label className={labelClass}>Billing Date</label>
                      <input 
                        type="date" 
                        value={selectedBillToEdit.createdAt ? format(new Date(selectedBillToEdit.createdAt), 'yyyy-MM-dd') : ''}
                        onChange={(e) => setSelectedBillToEdit({ ...selectedBillToEdit, createdAt: e.target.value })}
                        className={inputClass} 
                      />
                    </div>
                    {editingItems.some(item => {
                        const med = medicinesList.find(m => m.id === item.medicineId);
                        return med && med.medicineType === 'Tablet';
                      }) && (
                      (role?.toLowerCase() === 'admin' || role === 'Admin') ? (
                        <div>
                          <label className={labelClass}>Discount Deducted (%)</label>
                          <input 
                            type="number" 
                            value={selectedBillToEdit.discount} 
                            onChange={(e) => setSelectedBillToEdit({ ...selectedBillToEdit, discount: e.target.value })}
                            className={inputClass} 
                          />
                        </div>
                      ) : (
                        selectedBillToEdit.discount && parseFloat(selectedBillToEdit.discount) > 0 ? (
                          <div>
                            <label className={labelClass}>Discount Deducted (%)</label>
                            <div className={clsx(inputClass, "opacity-75 bg-slate-100 dark:bg-white/5")}>{parseFloat(selectedBillToEdit.discount).toFixed(2)}%</div>
                          </div>
                        ) : null
                      )
                    )}
                    <div>
                      <label className={labelClass}>Payment Method</label>
                      <div className="grid grid-cols-3 gap-2">
                        <button 
                          type="button"
                          onClick={() => setSelectedBillToEdit({ ...selectedBillToEdit, paymentMethod: 'Cash' })}
                          className={clsx("py-2.5 rounded-xl text-xs font-bold border transition-all duration-200", 
                            selectedBillToEdit.paymentMethod === 'Cash' 
                              ? (isLight ? "border-cyan-500 bg-cyan-50/50 text-cyan-700 shadow-sm" : "border-cyan-500/50 bg-cyan-500/10 text-cyan-400") 
                              : (isLight ? "border-slate-200 bg-white text-black hover:bg-slate-50" : "border-white/10 bg-black/20 text-slate-400 hover:bg-white/5")
                          )}
                        >
                          Cash
                        </button>
                        <button 
                          type="button"
                          onClick={() => setSelectedBillToEdit({ ...selectedBillToEdit, paymentMethod: 'UPI' })}
                          className={clsx("py-2.5 rounded-xl text-xs font-bold border transition-all duration-200", 
                            selectedBillToEdit.paymentMethod === 'UPI' 
                              ? (isLight ? "border-cyan-500 bg-cyan-50/50 text-cyan-700 shadow-sm" : "border-cyan-500/50 bg-cyan-500/10 text-cyan-400") 
                              : (isLight ? "border-slate-200 bg-white text-black hover:bg-slate-50" : "border-white/10 bg-black/20 text-slate-400 hover:bg-white/5")
                          )}
                        >
                          UPI
                        </button>
                        <button 
                          type="button"
                          onClick={() => setSelectedBillToEdit({ ...selectedBillToEdit, paymentMethod: 'Mixed' })}
                          className={clsx("py-2.5 rounded-xl text-xs font-bold border transition-all duration-200", 
                            selectedBillToEdit.paymentMethod === 'Mixed' 
                              ? (isLight ? "border-cyan-500 bg-cyan-50/50 text-cyan-700 shadow-sm" : "border-cyan-500/50 bg-cyan-500/10 text-cyan-400") 
                              : (isLight ? "border-slate-200 bg-white text-black hover:bg-slate-50" : "border-white/10 bg-black/20 text-slate-400 hover:bg-white/5")
                          )}
                        >
                          Mixed
                        </button>
                      </div>
                    </div>
                  </div>
                  
                  {selectedBillToEdit.paymentMethod === 'Cash' && (
                    <div className="mb-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className={labelClass}>Amount Paid By Patient</label>
                        <input 
                          type="number"
                          value={selectedBillToEdit.amountPaid}
                          onChange={(e) => setSelectedBillToEdit({ ...selectedBillToEdit, amountPaid: e.target.value })}
                          className={inputClass}
                        />
                      </div>
                    </div>
                  )}
                  {selectedBillToEdit.paymentMethod === 'Mixed' && (
                    <div className="mb-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className={labelClass}>Cash Amount</label>
                        <input 
                          type="number"
                          value={selectedBillToEdit.cashAmount}
                          onChange={(e) => setSelectedBillToEdit({ ...selectedBillToEdit, cashAmount: e.target.value })}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>UPI Amount</label>
                        <input 
                          type="number"
                          value={selectedBillToEdit.upiAmount}
                          onChange={(e) => setSelectedBillToEdit({ ...selectedBillToEdit, upiAmount: e.target.value })}
                          className={inputClass}
                        />
                      </div>
                    </div>
                  )}

                  {/* Edit Items row list */}
                  <div className="mb-6">
                    <h4 className="text-xs font-bold uppercase tracking-widest text-cyan-400 mb-3">Invoice Medicine Items</h4>
                    <div className="border rounded-2xl border-white/5 overflow-x-auto">
                      <table className="w-full text-left">
                        <thead>
                          <tr className="bg-black/20 text-[10px] uppercase tracking-wider text-slate-400">
                            <th className="p-3">Medicine Name</th>
                            <th className="p-3 w-32 text-center">Quantity</th>
                            <th className="p-3 text-right">Unit Price</th>
                            <th className="p-3 text-right">Amount</th>
                          </tr>
                        </thead>
                        <tbody>
                          {editingItems.map((item, index) => (
                            <tr key={index} className="border-b border-white/5 last:border-0 text-sm">
                              <td className="p-3 font-semibold">{item.medicineName}</td>
                              <td className="p-3">
                                <input 
                                  type="number"
                                  min="1"
                                  value={item.quantity}
                                  onChange={(e) => {
                                    if (e.target.value === '') {
                                      setEditingItems(prev => prev.map((inner, i) => 
                                        i === index ? { ...inner, quantity: '', amount: 0 } : inner
                                      ));
                                      return;
                                    }
                                    const val = parseInt(e.target.value, 10);
                                    if (isNaN(val)) return;
                                    setEditingItems(prev => prev.map((inner, i) => 
                                      i === index ? { ...inner, quantity: val, amount: val * inner.unitPrice } : inner
                                    ));
                                  }}
                                  className={clsx(inputClass, "p-1.5 text-center")} 
                                  autoComplete="off"
                                />
                              </td>
                              <td className="p-3 text-right">₹{parseFloat(item.unitPrice).toFixed(2)}</td>
                              <td className="p-3 text-right font-bold">₹{item.amount.toFixed(2)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="flex justify-end pt-4 mt-2">
                      <div className="text-right">
                        <div className="text-sm text-slate-500 mb-1">
                          Subtotal: ₹{editingItems.reduce((acc, curr) => acc + curr.amount, 0).toFixed(2)}
                        </div>
                        <div className="text-xl font-bold font-display text-emerald-500">
                          Total: ₹{Math.max(0, editingItems.reduce((acc, curr) => acc + curr.amount, 0) - (editingItems.some(item => medicinesList.find(m => m.id === item.medicineId)?.medicineType === 'Tablet') ? (editingItems.filter(item => medicinesList.find(m => m.id === item.medicineId)?.medicineType === 'Tablet').reduce((acc, curr) => acc + curr.amount, 0) * (parseFloat(selectedBillToEdit.discount) || 0) / 100) : 0)).toFixed(2)}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 pt-4 border-t border-white/5">
                    <button 
                      onClick={() => setSelectedBillToEdit(null)} 
                      className="px-4 py-2 text-sm text-slate-400 hover:text-white"
                    >
                      Cancel
                    </button>
                    <button 
                      onClick={handleSaveEditedBill}
                      disabled={isSubmitting}
                      className={clsx("px-6 py-2.5 bg-cyan-700 hover:bg-cyan-600 rounded-xl font-bold text-sm text-white", isSubmitting && "opacity-50 cursor-not-allowed")}
                    >
                      {isSubmitting ? 'Saving...' : 'Save & Sync'}
                    </button>
                  </div>
                </div>
              ) : (
                // Invoice search to edit
                <div className={clsx("p-6 rounded-3xl border backdrop-blur-xl", 
                  isLight ? "bg-white border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
                )}>
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                    <h3 className={clsx("text-lg font-bold font-display", isLight ? "text-black" : "text-white")}>Select Bill to Edit</h3>
                    <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                      <input
                        type="date"
                        value={editBillDate}
                        onChange={(e) => setEditBillDate(e.target.value)}
                        className={clsx(inputClass, "w-full sm:w-auto py-2")}
                        title="Filter by Date"
                      />
                      <div className="relative w-full sm:w-64">
                        <Search className={clsx("absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4", isLight ? "text-slate-400" : "text-black")} />
                        <input 
                          type="text" 
                          placeholder="Search invoice or patient..." 
                          value={searchBillQuery}
                          onChange={(e) => setSearchBillQuery(e.target.value)}
                          className={clsx(inputClass, "pl-10 py-2")} 
                        />
                      </div>
                    </div>
                  </div>
                  <div className="overflow-x-auto border rounded-2xl border-white/10">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className={clsx("text-[10px] uppercase tracking-widest border-b bg-black/10", isLight ? "text-black border-slate-200 bg-slate-50" : "text-slate-400 border-white/10")}>
                          <th className="p-4 font-semibold">Bill Number</th>
                          <th className="p-4 font-semibold">Patient Name</th>
                          <th className="p-4 font-semibold">Time</th>
                          <th className="p-4 font-semibold text-right">Total Amount</th>
                          <th className="p-4 font-semibold text-center w-24">Action</th>
                        </tr>
                      </thead>
                      <tbody className={clsx("text-sm", isLight ? "text-black" : "text-slate-300")}>
                        {filteredBillsToEdit.map((bill) => (
                            <tr key={bill.id} className={clsx("border-b last:border-0", isLight ? "border-slate-100" : "border-white/5")}>
                              <td className="p-4 font-bold text-cyan-400">{bill.billNumber}</td>
                              <td className="p-4 font-semibold">{bill.patientName}</td>
                              <td className="p-4 text-xs">{format(new Date(bill.createdAt), 'hh:mm a')}</td>
                              <td className="p-4 text-right font-medium text-emerald-400">₹{parseFloat(bill.totalAmount).toFixed(2)}</td>
                              <td className="p-4 text-center">
                                <button 
                                  onClick={() => handleSelectToEdit(bill)}
                                  className={clsx("p-2 rounded-lg transition-colors inline-flex", 
                                    isLight ? "text-cyan-600 hover:bg-cyan-50" : "text-cyan-400 hover:bg-cyan-500/10"
                                  )}
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'delete' && (
            <div className={clsx("p-6 rounded-3xl border backdrop-blur-xl", 
              isLight ? "bg-white border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
            )}>
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
                <div>
                  <h3 className={clsx("text-lg font-bold font-display", isLight ? "text-black" : "text-white")}>Delete Invoice</h3>
                  <p className={clsx("text-xs mt-0.5", isLight ? "text-black" : "text-slate-400")}>
                    Showing today's bills by default. Filter by date to view others.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
                  <div className="relative w-full sm:w-48">
                    <input 
                      type="date" 
                      value={deleteBillDate}
                      onChange={(e) => setDeleteBillDate(e.target.value)}
                      className={clsx(inputClass, "py-2")} 
                    />
                  </div>
                  <div className="relative w-full sm:w-64">
                    <Search className={clsx("absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4", isLight ? "text-slate-400" : "text-black")} />
                    <input 
                      type="text" 
                      placeholder="Search invoice or patient..." 
                      value={searchDeleteQuery}
                      onChange={(e) => setSearchDeleteQuery(e.target.value)}
                      className={clsx(inputClass, "pl-10 py-2")} 
                    />
                  </div>
                </div>
              </div>
              <div className="overflow-x-auto border rounded-2xl border-white/10">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className={clsx("text-[10px] uppercase tracking-widest border-b bg-black/10", isLight ? "text-black border-slate-200 bg-slate-50" : "text-slate-400 border-white/10")}>
                      <th className="p-4 font-semibold">Bill Number</th>
                      <th className="p-4 font-semibold">Patient Name</th>
                      <th className="p-4 font-semibold">Bill Time</th>
                      <th className="p-4 font-semibold text-right">Total Amount</th>
                      <th className="p-4 font-semibold text-center w-32">Action</th>
                    </tr>
                  </thead>
                  <tbody className={clsx("text-sm", isLight ? "text-black" : "text-slate-300")}>
                    {filteredBillsToDelete.map((bill) => {
                      const billTime = format(new Date(bill.createdAt), 'hh:mm a');
                      return (
                        <tr key={bill.id} className={clsx("border-b last:border-0", isLight ? "border-slate-100" : "border-white/5")}>
                          <td className="p-4 font-bold text-cyan-400">{bill.billNumber}</td>
                          <td className="p-4 font-semibold">{bill.patientName}</td>
                          <td className="p-4 text-xs font-mono">{billTime}</td>
                          <td className="p-4 text-right font-medium">₹{parseFloat(bill.totalAmount).toFixed(2)}</td>
                          <td className="p-4 text-center">
                            <button 
                              onClick={() => setConfirmDelete(bill.id)} 
                              className={clsx("px-3 py-1.5 rounded-lg flex items-center justify-center gap-1.5 mx-auto font-medium text-xs transition-colors", 
                                isLight ? "text-rose-600 bg-rose-55 hover:bg-rose-100" : "text-rose-400 bg-rose-500/10 hover:bg-rose-500/20"
                              )}
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Delete
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    {filteredBillsToDelete.length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-slate-500">
                          No bills found for {deleteBillDate || "all dates"}.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {confirmDelete !== null && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[150] flex items-center justify-center p-4">
                  <div className={clsx("p-6 rounded-3xl max-w-sm w-full border animate-in fade-in zoom-in-95 duration-200", 
                    isLight ? "bg-white border-slate-200 shadow-xl" : "bg-slate-900 border-white/10 shadow-2xl"
                  )}>
                    <h3 className={clsx("text-lg font-bold font-display mb-2", isLight ? "text-black" : "text-white")}>
                      Delete Bill
                    </h3>
                    <p className={clsx("text-sm mb-6", isLight ? "text-black" : "text-slate-300")}>
                      Are you sure you want to delete this bill?
                    </p>
                    <div className="flex justify-end gap-3">
                      <button 
                        onClick={() => setConfirmDelete(null)} 
                        className="px-4 py-2 rounded-xl text-sm font-semibold border border-slate-300 dark:border-slate-700 bg-transparent hover:bg-slate-100 dark:hover:bg-white/5 transition-all text-slate-600 dark:text-slate-300"
                      >
                        Cancel
                      </button>
                      <button 
                        onClick={() => handleDeleteBill(confirmDelete)}
                        className="px-4 py-2 rounded-xl text-sm font-semibold bg-red-600 hover:bg-red-700 text-white transition-all shadow-[0_0_15px_rgba(239,68,68,0.3)]"
                      >
                        Yes, Delete
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'generated' && (
            <div className={clsx("p-6 rounded-3xl border backdrop-blur-xl", 
              isLight ? "bg-white border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
            )}>
              {selectedPatientBill ? (
                <div>
                  <div className="flex justify-between items-center mb-6">
                    <h3 className={clsx("text-xl font-bold font-display", isLight ? "text-black" : "text-white")}>Bill Details</h3>
                    <button onClick={() => setSelectedPatientBill(null)} className="p-2 bg-slate-500/10 hover:bg-slate-500/20 rounded-full transition-colors">
                      <X className="w-5 h-5 text-slate-500" />
                    </button>
                  </div>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                    <div><p className="text-xs text-slate-500 font-bold uppercase mb-1">Patient Details</p><p className="font-bold">{selectedPatientBill.patientName}</p><p className="text-xs text-slate-400">{selectedPatientBill.mobileNumber}</p></div>
                    <div><p className="text-xs text-slate-500 font-bold uppercase mb-1">Doctor Name</p><p className="font-bold">{selectedPatientBill.doctorName}</p></div>
                    <div><p className="text-xs text-slate-500 font-bold uppercase mb-1">Payment Method</p><p className="font-bold text-cyan-500">{selectedPatientBill.paymentMethod}</p></div>
                    <div><p className="text-xs text-slate-500 font-bold uppercase mb-1">Total Amount</p><p className="font-bold text-emerald-500 text-lg">₹{parseFloat(selectedPatientBill.totalAmount).toFixed(2)}</p></div>
                  </div>

                  <div className="border border-white/10 rounded-xl overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-black/10 text-[10px] uppercase tracking-widest text-slate-400">
                        <tr>
                          <th className="p-3">Medicines</th>
                          <th className="p-3">Quantity</th>
                          <th className="p-3 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedPatientBill.items && selectedPatientBill.items.map((i: any, idx: number) => (
                          <tr key={idx} className="border-t border-white/10">
                            <td className="p-3 font-bold">{i.medicineName}</td>
                            <td className="p-3">{i.quantity}</td>
                            <td className="p-3 text-right">₹{parseFloat(i.amount).toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="mt-4 text-right">
                    {selectedPatientBill.items && selectedPatientBill.items.some((i: any) => medicinesList.find(m => m.id === i.medicineId)?.medicineType === 'Tablet') && parseFloat(selectedPatientBill.discount || '0') > 0 && (
                      <p className="text-xs text-emerald-500 font-bold uppercase tracking-widest mb-1">
                        Discount ({parseFloat(selectedPatientBill.discount || '0').toFixed(2)}%): -₹{(selectedPatientBill.items.filter((i: any) => medicinesList.find(m => m.id === i.medicineId)?.medicineType === 'Tablet').reduce((sum: number, i: any) => sum + parseFloat(i.amount), 0) * (parseFloat(selectedPatientBill.discount || '0') / 100)).toFixed(2)}
                      </p>
                    )}
                    <p className="text-xl font-bold font-display text-emerald-500">Total: ₹{parseFloat(selectedPatientBill.totalAmount).toFixed(2)}</p>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                    <h3 className={clsx("text-lg font-bold font-display", isLight ? "text-black" : "text-white")}>Today's Generated Bills</h3>
                    <div className="relative w-full sm:w-64">
                      <Search className={clsx("absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4", isLight ? "text-slate-400" : "text-black")} />
                      <input 
                        type="text" 
                        placeholder="Search invoice number..." 
                        value={searchBillQuery}
                        onChange={(e) => setSearchBillQuery(e.target.value)}
                        className={clsx(inputClass, "pl-10 py-2")} 
                      />
                    </div>
                  </div>
                  <div className="overflow-x-auto border rounded-2xl border-white/10">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className={clsx("text-[10px] uppercase tracking-widest border-b bg-black/10", isLight ? "text-black border-slate-200 bg-slate-50" : "text-slate-400 border-white/10")}>
                          <th className="p-4 font-semibold">Bill Number</th>
                          <th className="p-4 font-semibold">Patient Name</th>
                          <th className="p-4 font-semibold">Billing Date & Time</th>
                          <th className="p-4 font-semibold text-right">Total Amount</th>
                        </tr>
                      </thead>
                      <tbody className={clsx("text-sm", isLight ? "text-black" : "text-slate-300")}>
                        {billsList
                          .filter(b => b.billNumber?.toLowerCase().includes(searchBillQuery.toLowerCase()))
                          .filter(b => format(new Date(b.createdAt), 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd'))
                          .map((bill) => (
                          <tr key={bill.id} className={clsx("border-b last:border-0", isLight ? "border-slate-100" : "border-white/5")}>
                            <td className="p-4 font-bold text-cyan-400">{bill.billNumber}</td>
                            <td className="p-4 font-semibold text-blue-500 cursor-pointer hover:underline" onClick={() => setSelectedPatientBill(bill)}>{bill.patientName}</td>
                            <td className="p-4 text-xs">{format(new Date(bill.createdAt), 'dd MMM yyyy')} {format(new Date(bill.createdAt), 'hh:mm a')}</td>
                            <td className="p-4 text-right font-medium">₹{parseFloat(bill.totalAmount).toFixed(2)}</td>
                          </tr>
                        ))}
                        {billsList.filter(b => format(new Date(b.createdAt), 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd')).length === 0 && (
                          <tr><td colSpan={4} className="p-8 text-center text-slate-500">No bills generated today.</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
