import React, { useState, useEffect, useMemo, useCallback, useDeferredValue } from 'react';
import { Search, Download, Plus, Trash2, Calendar, Edit, ArrowLeftRight } from 'lucide-react';
import { clsx } from 'clsx';
import type { Theme, Role } from '../types';
import { getThemeClasses } from '../utils/theme';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format } from 'date-fns';
import { drawPdfHeader, generatePurchasePDF, generatePurchaseListPDF } from '../utils/pdfGenerator';
import { useTheme } from '../context/ThemeContext';

interface StocksViewProps {
  theme: Theme;
  role: Role;
  user: any;
}

export function StocksView({ theme, role, user }: StocksViewProps) {
  const isLight = theme === 'white';
  const themeStyles = getThemeClasses(theme);
  const { logoUrl } = useTheme();

  const [activeTab, setActiveTab] = useState<'available' | 'pharmacy_low' | 'godown_low' | 'purchase' | 'godown' | 'pharmacy' | 'history'>('available');
  
  const [medicines, setMedicines] = useState<any[]>([]);
  const [purchases, setPurchases] = useState<any[]>([]);
  const [stockHistory, setStockHistory] = useState<any[]>([]);

  // Search and Filters
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [fromDate, setFromDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [toDate, setToDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [historyFromDate, setHistoryFromDate] = useState('');
  const [historyToDate, setHistoryToDate] = useState('');
  const [appliedHistoryFromDate, setAppliedHistoryFromDate] = useState('');
  const [appliedHistoryToDate, setAppliedHistoryToDate] = useState('');

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [selectedMed, setSelectedMed] = useState<any>(null);

  // Stock Form Fields
  const [medName, setMedName] = useState('');
  const [medType, setMedType] = useState('Tablet');
  const [medExpiry, setMedExpiry] = useState('');
  const [medPrice, setMedPrice] = useState('');
  const [medStock, setMedStock] = useState('');
  const [medGodownStock, setMedGodownStock] = useState('');

  // Transfer Fields
  const [transferQty, setTransferQty] = useState('');

  // Purchase Form State
  const [showPurchaseForm, setShowPurchaseForm] = useState(false);
  const [editingPurchaseId, setEditingPurchaseId] = useState<number | null>(null);
  const [gstAmount, setGstAmount] = useState("");
  const [discountAmount, setDiscountAmount] = useState("");
  const [companyName, setCompanyName] = useState('');
  const [receivedDate, setReceivedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [receivedTime, setReceivedTime] = useState('');
  const [deliveredBy, setDeliveredBy] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [purchaseItems, setPurchaseItems] = useState<{ id?: number, medicineId?: number, medicineName: string, medicineType: string, pack: string, quantity: number, expiryDate?: string, unitPrice: number, mrp: number, totalPrice: number }[]>([]);

  // Form Med Add for Purchases
  const [pMedName, setPMedName] = useState('');
  const [pMedType, setPMedType] = useState('Tablet');
  const [pMedTypeOther, setPMedTypeOther] = useState('');
  const [pMedPack, setPMedPack] = useState('');
  const [pMedQty, setPMedQty] = useState('');
  const [pMedPrice, setPMedPrice] = useState('');
  const [pMedMrp, setPMedMrp] = useState('');
  const [pMedExpiry, setPMedExpiry] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchData = async () => {
    try {
      const [medRes, purRes, histRes] = await Promise.all([
        fetch('/api/medicines'),
        fetch('/api/purchases'),
        fetch('/api/stock-history')
      ]);
      const medData = await medRes.json();
      const purData = await purRes.json();
      const histData = await histRes.json();
      
      if (Array.isArray(medData)) setMedicines(medData);
      if (Array.isArray(purData)) setPurchases(purData);
      if (Array.isArray(histData)) setStockHistory(histData);
    } catch (e) {
      
    }
  };

  const handleOpenAddStock = () => {
    setMedName('');
    setMedType('Tablet');
    setMedExpiry('');
    setMedPrice('');
    setMedStock('');
    setMedGodownStock('');
    setShowAddModal(true);
  };

  const handleSaveAddStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;

    const nameToCheck = medName.trim().toLowerCase();
    if (medicines.some(m => m.medicineName.toLowerCase() === nameToCheck)) {
      alert("A medicine with this exact name already exists.");
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch('/api/medicines', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: medName,
          type: medType,
          expiry: medExpiry || '2099-12-31',
          price: parseFloat(medPrice) || 0,
          stock: parseInt(medStock, 10) || 0,
          godownStock: parseInt(medGodownStock, 10) || 0,
          createdBy: user?.id,
          user: user
        })
      });
      if (res.ok) {
        setSuccessMsg("Stock medicine created successfully!");
        setShowAddModal(false);
        fetchData();
        setTimeout(() => setSuccessMsg(''), 3000);
      } else {
        alert("Something went wrong. Please try again.");
      }
    } catch (e) {
      
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenEditStock = (med: any) => {
    setSelectedMed(med);
    setMedName(med.medicineName);
    setMedType(med.medicineType || 'Tablet');
    setMedExpiry(med.expiryDate ? format(new Date(med.expiryDate), 'yyyy-MM-dd') : '');
    setMedPrice(parseFloat(med.mrpPrice || '0').toString());
    setMedStock(med.stockQuantity.toString());
    setMedGodownStock((med.godownStock || 0).toString());
    setShowEditModal(true);
  };

  const handleSaveEditStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    if (!selectedMed) return;

    const parsedStock = parseInt(medStock, 10) || 0;
    const parsedGodownStock = parseInt(medGodownStock, 10) || 0;
    const parsedPrice = parseFloat(medPrice) || 0;

    if (parsedStock < 0 || parsedGodownStock < 0) {
      alert("Stock values cannot be negative.");
      return;
    }

    if (parsedPrice < 0) {
      alert("Price cannot be negative.");
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch(`/api/medicines/${selectedMed.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          medicineName: medName.trim(),
          medicineType: medType.trim(),
          expiryDate: medExpiry || '2099-12-31',
          mrpPrice: parsedPrice,
          stockQuantity: parsedStock,
          godownStock: parsedGodownStock,
          user: user
        })
      });
      if (res.ok) {
        setSuccessMsg("Medicine and stock updated successfully.");
        setShowEditModal(false);
        fetchData();
        setTimeout(() => setSuccessMsg(''), 4000);
      } else {
        alert("Something went wrong. Please try again.");
      }
    } catch (e) {
      
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteStock = async (medId: number, name: string) => {
    const confirm = window.confirm(`Are you sure you want to permanently delete stock/medicine "${name}"? This action is irreversible.`);
    if (!confirm) return;
    try {
      const queryParams = `?userId=${user?.id || ''}&userName=${encodeURIComponent(user?.fullName || '')}&userRole=${user?.role || ''}`;
      const res = await fetch(`/api/medicines/${medId}${queryParams}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setSuccessMsg(`"${name}" deleted successfully from stock records.`);
        fetchData();
        setTimeout(() => setSuccessMsg(''), 3000);
      } else {
        alert("Something went wrong. Please try again.");
      }
    } catch (e) {
      
    }
  };

  const handleOpenTransfer = (med: any) => {
    setSelectedMed(med);
    setTransferQty('');
    setShowTransferModal(true);
  };

  const handleTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    if (!selectedMed) return;
    const qty = parseInt(transferQty, 10);
    if (isNaN(qty) || qty <= 0) {
      alert("Please enter a valid transfer quantity.");
      return;
    }
    if (qty > selectedMed.godownStock) {
      alert("Insufficient stock in Godown.");
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch('/api/stock-transfer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          medicineId: selectedMed.id,
          transferQuantity: qty,
          user
        })
      });
      if (res.ok) {
        setSuccessMsg(`Transferred ${qty} units of ${selectedMed.medicineName} successfully!`);
        setShowTransferModal(false);
        fetchData();
        setTimeout(() => setSuccessMsg(''), 3000);
      } else {
        const errData = await res.json();
        alert("Something went wrong. Please try again.");
      }
    } catch (e) {
      
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddPurchaseItem = () => {
    if (!pMedName || !pMedQty) return;
    const qty = parseInt(pMedQty, 10);
    const mrp = parseFloat(pMedMrp) || 0;
    const productAmt = parseFloat(pMedPrice) || 0;
    
    // Check if medicine already exists to match ID
    const matchingMed = medicines.find(m => m.medicineName.toLowerCase() === pMedName.toLowerCase());

    setPurchaseItems([...purchaseItems, {
      medicineId: matchingMed?.id,
      medicineName: pMedName,
      medicineType: pMedType === 'Others' && pMedTypeOther ? pMedTypeOther : pMedType,
      pack: pMedPack,
      quantity: qty,
      expiryDate: pMedExpiry || (matchingMed?.expiryDate ? format(new Date(matchingMed.expiryDate), 'yyyy-MM-dd') : ''),
      unitPrice: productAmt / (qty || 1),
      mrp: mrp,
      totalPrice: productAmt
    }]);
    setPMedName('');
    setPMedTypeOther('');
    setPMedPack('');
    setPMedQty('');
    setPMedPrice('');
    setPMedMrp('');
    setPMedExpiry('');
  };

  const handleEditPurchaseItem = (index: number) => {
    const item = purchaseItems[index];
    setPMedName(item.medicineName);
    if (['Tablet', 'Syrup', 'Injection', 'Capsule', 'Drops', 'Cream', 'Ointment', 'Powder', 'Soap'].includes(item.medicineType)) {
      setPMedType(item.medicineType);
      setPMedTypeOther('');
    } else {
      setPMedType('Others');
      setPMedTypeOther(item.medicineType);
    }
    setPMedPack(item.pack || '');
    setPMedQty(item.quantity.toString());
    setPMedPrice(item.totalPrice.toString());
    setPMedMrp(item.mrp ? item.mrp.toString() : '');
    setPMedExpiry(item.expiryDate || '');
    
    const updated = [...purchaseItems];
    updated.splice(index, 1);
    setPurchaseItems(updated);
  };

  const handleRemovePurchaseItem = (index: number) => {
    const updated = [...purchaseItems];
    updated.splice(index, 1);
    setPurchaseItems(updated);
  };

  const handleSavePurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setIsLoading(true);
    const gstValCheck = parseFloat(gstAmount) || 0;
    const discountValCheck = parseFloat(discountAmount) || 0;
    const subTotalCheck = purchaseItems.reduce((sum, item) => sum + item.totalPrice, 0);
    if (gstValCheck < 0) { alert("GST Amount cannot be negative."); setIsLoading(false); return; }
    if (discountValCheck < 0) { alert("Discount Amount cannot be negative."); setIsLoading(false); return; }
    if (discountValCheck > subTotalCheck + gstValCheck) { alert("Discount Amount cannot exceed Product Subtotal plus GST Amount."); setIsLoading(false); return; }

    const subTotal = purchaseItems.reduce((sum, item) => sum + item.totalPrice, 0);
    const gstVal = parseFloat(gstAmount) || 0;
    const discountVal = parseFloat(discountAmount) || 0;
    const totalAmount = subTotal + gstVal - discountVal;
    if (totalAmount < 0) { alert("Total Amount cannot be negative."); setIsLoading(false); return; }

    try {
      const url = editingPurchaseId ? `/api/purchases/${editingPurchaseId}` : '/api/purchases';
      const method = editingPurchaseId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName,
          receivedDate,
          receivedTime,
          deliveredBy,
          invoiceNumber,
          totalAmount,
          gstAmount: gstVal,
          discountAmount: discountVal,
          items: purchaseItems,
          createdBy: user?.id,
          user
        })
      });

      if (res.ok) {
        setSuccessMsg(editingPurchaseId ? "Purchase entry updated successfully!" : "Purchase entry saved successfully.");
        setTimeout(() => setSuccessMsg(''), 3000);
        setShowPurchaseForm(false);
        setEditingPurchaseId(null);
        setCompanyName('');
        setReceivedTime('');
        setDeliveredBy('');
        setInvoiceNumber('');
        setGstAmount('');
        setDiscountAmount('');
        setPurchaseItems([]);
        fetchData();
      }
    } catch (e) {
      
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditPurchase = (purchase: any) => {
    setEditingPurchaseId(purchase.id);
    setCompanyName(purchase.companyName || '');
    setReceivedDate(purchase.receivedDate ? format(new Date(purchase.receivedDate), 'yyyy-MM-dd') : '');
    setReceivedTime(purchase.receivedTime || '');
    setDeliveredBy(purchase.deliveredBy);
    setInvoiceNumber(purchase.invoiceNumber);
    setGstAmount(purchase.gstAmount || "");
    setDiscountAmount(purchase.discountAmount || "");
    setPurchaseItems(purchase.items?.map((item: any) => ({
      id: item.id,
      medicineId: item.medicineId,
      medicineName: item.medicineName,
      medicineType: item.medicineType,
      pack: item.pack || '',
      quantity: item.quantity,
      expiryDate: item.expiryDate ? format(new Date(item.expiryDate), 'yyyy-MM-dd') : '',
      unitPrice: parseFloat(item.unitPrice || '0'),
      mrp: parseFloat(item.mrp || item.unitPrice || '0'),
      totalPrice: parseFloat(item.totalPrice || '0')
    })) || []);
    setShowPurchaseForm(true);
  };

  const handleDeletePurchase = async (purchaseId: number, invoice: string) => {
    const confirm = window.confirm(`Are you sure you want to permanently delete Purchase Entry with Invoice "${invoice}"? Corresponding Godown stock increases will be reversed.`);
    if (!confirm) return;
    try {
      const res = await fetch(`/api/purchases/${purchaseId}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setSuccessMsg(`Purchase Invoice "${invoice}" deleted successfully.`);
        fetchData();
        setTimeout(() => setSuccessMsg(''), 3000);
      } else {
        alert("Something went wrong. Please try again.");
      }
    } catch (e) {
      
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
      
    }
  };

  // Helper to identify Fee items
  const isFeeItemData = (m: any) => {
    const type = (m.medicineType || '').toLowerCase();
    const name = (m.medicineName || '').toLowerCase();
    return type === 'fees' || 
           type.includes('fee') ||
           name.includes('fee') || 
           name.includes('fees') || 
           name.includes('consultation') || 
           name.includes('charge') || 
           name.includes('charges');
  };

  // View Filtering
  const availableStock = useMemo(() => medicines.filter(m => !isFeeItemData(m) && (deferredSearchQuery === '' || m.medicineName.toLowerCase().includes(deferredSearchQuery.toLowerCase()))), [medicines, deferredSearchQuery]);
  const pharmacyLowStock = useMemo(() => availableStock.filter(m => m.stockQuantity < 10), [availableStock]);
  const godownLowStock = useMemo(() => availableStock.filter(m => m.godownStock < 10), [availableStock]);

  const filteredPurchases = useMemo(() => purchases.filter(p => {
    let match = true;
    if (deferredSearchQuery) {
      match = match && (p.invoiceNumber?.toLowerCase().includes(deferredSearchQuery.toLowerCase()) || p.companyName?.toLowerCase().includes(deferredSearchQuery.toLowerCase()));
    }
    const pDate = format(new Date(p.receivedDate), 'yyyy-MM-dd');
    
    if (fromDate || toDate) {
      if (fromDate && pDate < fromDate) match = false;
      if (toDate && pDate > toDate) match = false;
    }
    
    return match;
  }), [purchases, deferredSearchQuery, fromDate, toDate]);

  const filteredHistory = useMemo(() => stockHistory.filter(h => {
    // Exclude any history of fee items
    if (h.medicineName) {
      const nameLower = h.medicineName.toLowerCase();
      if (
        nameLower.includes('fee') || 
        nameLower.includes('fees') || 
        nameLower.includes('consultation') || 
        nameLower.includes('charge') || 
        nameLower.includes('charges')
      ) {
        return false;
      }
    }

    let match = true;
    if (deferredSearchQuery) {
      match = match && (h.medicineName?.toLowerCase().includes(deferredSearchQuery.toLowerCase()) || h.userName?.toLowerCase().includes(deferredSearchQuery.toLowerCase()));
    }
    const hDate = format(new Date(h.createdAt), 'yyyy-MM-dd');
    if (appliedHistoryFromDate || appliedHistoryToDate) {
      if (appliedHistoryFromDate && hDate < appliedHistoryFromDate) match = false;
      if (appliedHistoryToDate && hDate > appliedHistoryToDate) match = false;
    } else {
      const today = format(new Date(), 'yyyy-MM-dd');
      if (hDate !== today) match = false;
    }
    return match;
  }), [stockHistory, deferredSearchQuery, appliedHistoryFromDate, appliedHistoryToDate]);

  // Pagination logic
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, deferredSearchQuery, fromDate, toDate, appliedHistoryFromDate, appliedHistoryToDate]);

  const getPaginated = (list: any[]) => {
    const totalPages = Math.max(1, Math.ceil(list.length / itemsPerPage));
    const safeCurrentPage = Math.min(currentPage, totalPages);
    const startIndex = (safeCurrentPage - 1) * itemsPerPage;
    return {
      paginatedList: list.slice(startIndex, startIndex + itemsPerPage),
      totalPages,
      safeCurrentPage
    };
  };

  const paginatedAvailable = getPaginated(availableStock);
  const paginatedPharmacyLow = getPaginated(pharmacyLowStock);
  const paginatedGodownLow = getPaginated(godownLowStock);
  const paginatedPurchases = getPaginated(filteredPurchases);
  const paginatedHistory = getPaginated(filteredHistory);

  const cardClass = clsx("p-6 rounded-3xl border backdrop-blur-xl", isLight ? "bg-white border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10");
  const labelClass = clsx("block mb-2 text-sm font-bold uppercase tracking-wider", isLight ? "text-black" : "text-slate-400");
  const inputClass = clsx(
    "w-full px-4 py-3 rounded-xl border focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all font-medium",
    isLight 
      ? "bg-white border-slate-200 text-slate-800 placeholder-slate-400" 
      : "bg-slate-900/50 border-white/10 text-white placeholder-slate-500"
  );
  const btnClass = "px-4 py-2 bg-cyan-600 text-white font-bold rounded-xl hover:bg-cyan-700 transition-colors flex items-center gap-2 whitespace-nowrap text-sm";
  const dangerBtnClass = "px-3 py-1.5 bg-red-600/10 text-red-500 hover:bg-red-600 hover:text-white font-bold rounded-lg transition-all flex items-center gap-1.5 text-xs border border-red-500/20";
  const editBtnClass = "px-3 py-1.5 bg-cyan-600/10 text-cyan-500 hover:bg-cyan-600 hover:text-white font-bold rounded-lg transition-all flex items-center gap-1.5 text-xs border border-cyan-500/20";
  const transferBtnClass = "px-3 py-1.5 bg-purple-600/10 text-purple-500 hover:bg-purple-600 hover:text-white font-bold rounded-lg transition-all flex items-center gap-1.5 text-xs border border-purple-500/20";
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
            <button
              key={i}
              onClick={() => setCurrentPage(i + 1)}
              className={clsx("w-8 h-8 flex items-center justify-center rounded-lg font-bold text-sm transition-all flex-shrink-0",
                safeCurrentPage === i + 1
                  ? "bg-cyan-500 text-white shadow-md"
                  : isLight ? "hover:bg-slate-100 text-slate-600" : "hover:bg-white/10 text-slate-300"
              )}
            >
              {i + 1}
            </button>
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

  return (
    <div className="flex flex-col gap-6 lg:gap-8 h-full">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className={clsx("text-3xl font-bold font-display tracking-tight mb-2", isLight ? "text-black" : "text-white")}>
            Stocks Portal
          </h1>
          <p className={clsx("text-sm font-medium", isLight ? "text-black" : "text-slate-400")}>
            Comprehensive stocks inventory management, stock records, and histories
          </p>
        </div>
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-500/20 text-emerald-500 font-bold border border-emerald-500/30 text-center animate-pulse">
          {successMsg}
        </div>
      )}

      {/* Selector and Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="w-full md:max-w-xs">
          <label className={clsx("block mb-1 text-xs font-bold uppercase", isLight ? "text-black" : "text-slate-400")}>Select Module</label>
          <select
            value={activeTab}
            onChange={(e) => setActiveTab(e.target.value as any)}
            className={inputClass}
          >
            <option value="available">Available Stock</option>
            <option value="pharmacy_low">Pharmacy Low Stock</option>
            <option value="godown_low">Godown Low Stock</option>
            <option value="purchase">Purchase (Purchases List)</option>
            <option value="godown">Godown Stock</option>
            <option value="pharmacy">Pharmacy Stock</option>
            {role !== 'nurse' && <option value="history">Stock History</option>}
          </select>
        </div>

        <div className="w-full md:max-w-sm">
          <label className={clsx("block mb-1 text-xs font-bold uppercase", isLight ? "text-black" : "text-slate-400")}>Search records</label>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search by Medicine Name..." 
              value={searchQuery} 
              onChange={e => setSearchQuery(e.target.value)} 
              className={clsx(inputClass, "pl-9")} 
            />
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {activeTab === 'available' && (
          <div className={cardClass}>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
              <h2 className={clsx("text-xl font-bold", isLight ? "text-black" : "text-white")}>Available Stock (Combined)</h2>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => handleDownloadPDF('Available Stock', ['Medicine Name', 'Category', 'Pharmacy Stock', 'Godown Stock', 'Total Stock', 'Expiry Date'], availableStock.map(m => [m.medicineName, m.medicineType || 'N/A', m.stockQuantity.toString(), m.godownStock.toString(), (m.stockQuantity + m.godownStock).toString(), m.expiryDate ? format(new Date(m.expiryDate), 'dd MMM yyyy') : 'N/A']))}
                  className={btnClass}
                >
                  <Download className="w-4 h-4" /> Download PDF
                </button>
                {role === 'admin' && (
                  <button onClick={handleOpenAddStock} className={btnClass}>
                    <Plus className="w-4 h-4" /> Add Stock
                  </button>
                )}
              </div>
            </div>
            <div className="hidden md:block overflow-x-auto border rounded-2xl border-black/5 dark:border-white/10">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className={clsx("text-xs uppercase tracking-widest border-b", isLight ? "text-black border-slate-200 bg-slate-50" : "text-slate-400 border-white/10 bg-black/10")}>
                    <th className="p-4 font-semibold">Medicine Name</th>
                    <th className="p-4 font-semibold">Category</th>
                    <th className="p-4 font-semibold">Pharmacy Stock</th>
                    <th className="p-4 font-semibold">Godown Stock</th>
                    <th className="p-4 font-semibold">Total Stock</th>
                    <th className="p-4 font-semibold">Expiry Date</th>
                    {role === 'admin' && <th className="p-4 font-semibold text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className={clsx("text-sm", isLight ? "text-black" : "text-slate-300")}>
                  {paginatedAvailable.paginatedList.map(m => (
                    <tr key={m.id} className={clsx("border-b last:border-0", isLight ? "border-slate-100 hover:bg-slate-50" : "border-white/5 hover:bg-white/5")}>
                      <td className="p-4 font-bold">{m.medicineName}</td>
                      <td className="p-4">{m.medicineType}</td>
                      <td className="p-4 font-bold text-emerald-500">{m.stockQuantity}</td>
                      <td className="p-4 font-bold text-purple-500">{m.godownStock}</td>
                      <td className="p-4 font-bold text-cyan-500">{m.stockQuantity + m.godownStock}</td>
                      <td className="p-4">{m.expiryDate ? format(new Date(m.expiryDate), 'dd MMM yyyy') : 'N/A'}</td>
                      {role === 'admin' && (
                        <td className="p-4 text-right">
                          <div className="flex gap-2 justify-end">
                            <button onClick={() => handleOpenEditStock(m)} className={editBtnClass} title="Edit Stock Details">
                              <Edit className="w-3.5 h-3.5" /> Edit
                            </button>
                            <button onClick={() => handleDeleteStock(m.id, m.medicineName)} className={dangerBtnClass} title="Delete Stock Record">
                              <Trash2 className="w-3.5 h-3.5" /> Delete
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                  {availableStock.length === 0 && (
                    <tr><td colSpan={role === 'admin' ? 7 : 6} className="p-8 text-center text-slate-500 font-semibold">No stock items found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobile Card Layout */}
            <div className="block md:hidden space-y-4">
              {paginatedAvailable.paginatedList.map(m => (
                <div key={m.id} className={clsx("p-4 rounded-xl border flex flex-col gap-3", isLight ? "bg-white border-slate-200 shadow-sm" : "bg-white/5 border-white/10")}>
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-bold text-lg">{m.medicineName}</h4>
                      <span className="text-sm text-slate-500">{m.medicineType || 'N/A'}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-xs text-slate-500 block">Total</span>
                      <span className="font-bold text-cyan-500 text-lg">{m.stockQuantity + m.godownStock}</span>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-3 gap-2 mt-2 text-center">
                    <div className="flex flex-col">
                      <span className="text-xs text-slate-500 mb-1">Pharmacy</span>
                      <span className="font-bold text-emerald-500">{m.stockQuantity}</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-xs text-slate-500 mb-1">Godown</span>
                      <span className="font-bold text-purple-500">{m.godownStock}</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-xs text-slate-500 mb-1">Expiry</span>
                      <span className="font-semibold text-sm truncate">{m.expiryDate ? format(new Date(m.expiryDate), 'dd MMM yy') : 'N/A'}</span>
                    </div>
                  </div>

                  {role === 'admin' && (
                    <div className="flex justify-end gap-2 mt-2 pt-3 border-t border-black/5 dark:border-white/10">
                      <button onClick={() => handleOpenEditStock(m)} className={clsx(editBtnClass, "flex-1 justify-center")} title="Edit Stock Details">
                        <Edit className="w-4 h-4" /> Edit
                      </button>
                      <button onClick={() => handleDeleteStock(m.id, m.medicineName)} className={clsx(dangerBtnClass, "flex-1 justify-center")} title="Delete Stock Record">
                        <Trash2 className="w-4 h-4" /> Delete
                      </button>
                    </div>
                  )}
                </div>
              ))}
              {availableStock.length === 0 && (
                <div className="p-8 text-center text-slate-500 font-semibold">No stock items found.</div>
              )}
            </div>
            {renderPagination(paginatedAvailable.totalPages, paginatedAvailable.safeCurrentPage)}
          </div>
        )}

        {activeTab === 'pharmacy_low' && (
          <div className={cardClass}>
            <div className="flex justify-between items-center mb-6">
              <h2 className={clsx("text-xl font-bold", isLight ? "text-black" : "text-white")}>Pharmacy Low Stock (Below 10)</h2>
              <button 
                onClick={() => handleDownloadPDF('Pharmacy Low Stock', ['Medicine Name', 'Category', 'Available Quantity', 'Expiry Date'], pharmacyLowStock.map(m => [m.medicineName, m.medicineType || 'N/A', m.stockQuantity.toString(), m.expiryDate ? format(new Date(m.expiryDate), 'dd MMM yyyy') : 'N/A']))}
                className={btnClass}
              >
                <Download className="w-4 h-4" /> Download PDF
              </button>
            </div>
            <div className="overflow-x-auto border rounded-2xl border-black/5 dark:border-white/10">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className={clsx("text-xs uppercase tracking-widest border-b", isLight ? "text-black border-slate-200 bg-slate-50" : "text-slate-400 border-white/10 bg-black/10")}>
                    <th className="p-4 font-semibold">Medicine Name</th>
                    <th className="p-4 font-semibold">Category</th>
                    <th className="p-4 font-semibold">Available Quantity</th>
                    <th className="p-4 font-semibold">Expiry Date</th>
                    {role === 'admin' && <th className="p-4 font-semibold text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className={clsx("text-sm", isLight ? "text-black" : "text-slate-300")}>
                  {paginatedPharmacyLow.paginatedList.map(m => (
                    <tr key={m.id} className={clsx("border-b last:border-0", isLight ? "border-slate-100 hover:bg-slate-50" : "border-white/5 hover:bg-white/5")}>
                      <td className="p-4 font-bold">{m.medicineName}</td>
                      <td className="p-4">{m.medicineType}</td>
                      <td className="p-4 font-bold text-orange-500">{m.stockQuantity}</td>
                      <td className="p-4">{m.expiryDate ? format(new Date(m.expiryDate), 'dd MMM yyyy') : 'N/A'}</td>
                      {role === 'admin' && (
                        <td className="p-4 text-right">
                          <div className="flex gap-2 justify-end">
                            <button onClick={() => handleOpenEditStock(m)} className={editBtnClass}>
                              <Edit className="w-3.5 h-3.5" /> Update Stock / Details
                            </button>
                            <button onClick={() => handleDeleteStock(m.id, m.medicineName)} className={dangerBtnClass}>
                              <Trash2 className="w-3.5 h-3.5" /> Delete Record
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                  {pharmacyLowStock.length === 0 && (
                    <tr><td colSpan={role === 'admin' ? 5 : 4} className="p-8 text-center text-slate-500">No pharmacy items have low stock.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            {renderPagination(paginatedPharmacyLow.totalPages, paginatedPharmacyLow.safeCurrentPage)}
          </div>
        )}

        {activeTab === 'godown_low' && (
          <div className={cardClass}>
            <div className="flex justify-between items-center mb-6">
              <h2 className={clsx("text-xl font-bold", isLight ? "text-black" : "text-white")}>Godown Low Stock (Below 10)</h2>
              <button 
                onClick={() => handleDownloadPDF('Godown Low Stock', ['Medicine Name', 'Category', 'Available Quantity', 'Expiry Date'], godownLowStock.map(m => [m.medicineName, m.medicineType || 'N/A', m.godownStock.toString(), m.expiryDate ? format(new Date(m.expiryDate), 'dd MMM yyyy') : 'N/A']))}
                className={btnClass}
              >
                <Download className="w-4 h-4" /> Download PDF
              </button>
            </div>
            <div className="overflow-x-auto border rounded-2xl border-black/5 dark:border-white/10">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className={clsx("text-xs uppercase tracking-widest border-b", isLight ? "text-black border-slate-200 bg-slate-50" : "text-slate-400 border-white/10 bg-black/10")}>
                    <th className="p-4 font-semibold">Medicine Name</th>
                    <th className="p-4 font-semibold">Category</th>
                    <th className="p-4 font-semibold">Available Quantity</th>
                    <th className="p-4 font-semibold">Expiry Date</th>
                    {role === 'admin' && <th className="p-4 font-semibold text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className={clsx("text-sm", isLight ? "text-black" : "text-slate-300")}>
                  {paginatedGodownLow.paginatedList.map(m => (
                    <tr key={m.id} className={clsx("border-b last:border-0", isLight ? "border-slate-100 hover:bg-slate-50" : "border-white/5 hover:bg-white/5")}>
                      <td className="p-4 font-bold">{m.medicineName}</td>
                      <td className="p-4">{m.medicineType}</td>
                      <td className="p-4 font-bold text-orange-500">{m.godownStock}</td>
                      <td className="p-4">{m.expiryDate ? format(new Date(m.expiryDate), 'dd MMM yyyy') : 'N/A'}</td>
                      {role === 'admin' && (
                        <td className="p-4 text-right">
                          <div className="flex gap-2 justify-end">
                            <button onClick={() => handleOpenEditStock(m)} className={editBtnClass}>
                              <Edit className="w-3.5 h-3.5" /> Update Stock / Details
                            </button>
                            <button onClick={() => handleDeleteStock(m.id, m.medicineName)} className={dangerBtnClass}>
                              <Trash2 className="w-3.5 h-3.5" /> Delete Record
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                  {godownLowStock.length === 0 && (
                    <tr><td colSpan={role === 'admin' ? 5 : 4} className="p-8 text-center text-slate-500">No godown items have low stock.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            {renderPagination(paginatedGodownLow.totalPages, paginatedGodownLow.safeCurrentPage)}
          </div>
        )}

        {activeTab === 'godown' && (
          <div className={cardClass}>
            <div className="flex justify-between items-center mb-6">
              <h2 className={clsx("text-xl font-bold", isLight ? "text-black" : "text-white")}>Godown Stock</h2>
              <div className="flex gap-2">
                <button 
                  onClick={() => handleDownloadPDF('Godown Stock', ['Medicine Name', 'Category', 'Quantity', 'Expiry Date'], availableStock.map(m => [m.medicineName, m.medicineType || 'N/A', m.godownStock.toString(), m.expiryDate ? format(new Date(m.expiryDate), 'dd MMM yyyy') : 'N/A']))}
                  className={btnClass}
                >
                  <Download className="w-4 h-4" /> Download PDF
                </button>
                {role === 'admin' && (
                  <button onClick={handleOpenAddStock} className={btnClass}>
                    <Plus className="w-4 h-4" /> Add Stock
                  </button>
                )}
              </div>
            </div>
            <div className="overflow-x-auto border rounded-2xl border-black/5 dark:border-white/10">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className={clsx("text-xs uppercase tracking-widest border-b", isLight ? "text-black border-slate-200 bg-slate-50" : "text-slate-400 border-white/10 bg-black/10")}>
                    <th className="p-4 font-semibold">Medicine Name</th>
                    <th className="p-4 font-semibold">Category</th>
                    <th className="p-4 font-semibold">Quantity</th>
                    <th className="p-4 font-semibold">Expiry Date</th>
                    {role === 'admin' && <th className="p-4 font-semibold text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className={clsx("text-sm", isLight ? "text-black" : "text-slate-300")}>
                  {paginatedAvailable.paginatedList.map(m => (
                    <tr key={m.id} className={clsx("border-b last:border-0", isLight ? "border-slate-100 hover:bg-slate-50" : "border-white/5 hover:bg-white/5")}>
                      <td className="p-4 font-bold">{m.medicineName}</td>
                      <td className="p-4">{m.medicineType}</td>
                      <td className="p-4 font-bold text-purple-500">{m.godownStock}</td>
                      <td className="p-4">{m.expiryDate ? format(new Date(m.expiryDate), 'dd MMM yyyy') : 'N/A'}</td>
                      {role === 'admin' && (
                        <td className="p-4 text-right">
                          <div className="flex gap-2 justify-end">
                            <button onClick={() => handleOpenEditStock(m)} className={editBtnClass}>
                              <Edit className="w-3.5 h-3.5" /> Edit
                            </button>
                            <button onClick={() => handleDeleteStock(m.id, m.medicineName)} className={dangerBtnClass}>
                              <Trash2 className="w-3.5 h-3.5" /> Delete
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            {renderPagination(paginatedAvailable.totalPages, paginatedAvailable.safeCurrentPage)}
            </div>
          </div>
        )}

        {activeTab === 'pharmacy' && (
          <div className={cardClass}>
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className={clsx("text-xl font-bold", isLight ? "text-black" : "text-white")}>Pharmacy Stock</h2>
                <p className={clsx("text-xs", isLight ? "text-black" : "text-slate-400")}>Pharmacy Stock only updates when manually edited and saved by Admin or Doctor.</p>
              </div>
              <div className="flex gap-2">
                <button 
                  onClick={() => handleDownloadPDF('Pharmacy Stock', ['Medicine Name', 'Category', 'Quantity', 'Expiry Date'], availableStock.map(m => [m.medicineName, m.medicineType || 'N/A', m.stockQuantity.toString(), m.expiryDate ? format(new Date(m.expiryDate), 'dd MMM yyyy') : 'N/A']))}
                  className={btnClass}
                >
                  <Download className="w-4 h-4" /> Download PDF
                </button>
                {role === 'admin' && (
                  <button onClick={handleOpenAddStock} className={btnClass}>
                    <Plus className="w-4 h-4" /> Add Stock
                  </button>
                )}
              </div>
            </div>
            <div className="overflow-x-auto border rounded-2xl border-black/5 dark:border-white/10">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className={clsx("text-xs uppercase tracking-widest border-b", isLight ? "text-black border-slate-200 bg-slate-50" : "text-slate-400 border-white/10 bg-black/10")}>
                    <th className="p-4 font-semibold">Medicine Name</th>
                    <th className="p-4 font-semibold">Category</th>
                    <th className="p-4 font-semibold">Quantity</th>
                    <th className="p-4 font-semibold">Expiry Date</th>
                    {role === 'admin' && <th className="p-4 font-semibold text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className={clsx("text-sm", isLight ? "text-black" : "text-slate-300")}>
                  {paginatedAvailable.paginatedList.map(m => (
                    <tr key={m.id} className={clsx("border-b last:border-0", isLight ? "border-slate-100 hover:bg-slate-50" : "border-white/5 hover:bg-white/5")}>
                      <td className="p-4 font-bold">{m.medicineName}</td>
                      <td className="p-4">{m.medicineType}</td>
                      <td className="p-4 font-bold text-emerald-500">{m.stockQuantity}</td>
                      <td className="p-4">{m.expiryDate ? format(new Date(m.expiryDate), 'dd MMM yyyy') : 'N/A'}</td>
                      {role === 'admin' && (
                        <td className="p-4 text-right">
                          <div className="flex gap-2 justify-end">
                            <button onClick={() => handleOpenEditStock(m)} className={editBtnClass}>
                              <Edit className="w-3.5 h-3.5" /> Update Quantity / Edit
                            </button>
                            <button onClick={() => handleDeleteStock(m.id, m.medicineName)} className={dangerBtnClass}>
                              <Trash2 className="w-3.5 h-3.5" /> Delete
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            {renderPagination(paginatedAvailable.totalPages, paginatedAvailable.safeCurrentPage)}
            </div>
          </div>
        )}

        {activeTab === 'history' && (
          <div className={cardClass}>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
              <h2 className={clsx("text-xl font-bold", isLight ? "text-black" : "text-white")}>Stock History</h2>
              <div className="flex flex-wrap items-center gap-2">
                <input type="date" value={historyFromDate} onChange={e=>setHistoryFromDate(e.target.value)} className={clsx(inputClass, "w-auto py-2")} title="From Date" />
                <input type="date" value={historyToDate} onChange={e=>setHistoryToDate(e.target.value)} className={clsx(inputClass, "w-auto py-2")} title="To Date" />
                <button 
                  onClick={() => {
                    setAppliedHistoryFromDate(historyFromDate);
                    setAppliedHistoryToDate(historyToDate);
                  }}
                  className={clsx(btnClass, "px-4")}
                >
                  Search
                </button>
                <button 
                  onClick={() => handleDownloadPDF('Stock History', ['Medicine Name', 'Action', 'Old Stock', 'New Stock', 'Updated By', 'Role', 'Date', 'Time'], filteredHistory.map(h => [h.medicineName || 'N/A', h.action || 'Edit', h.previousValue?.toString() || '-', h.newValue?.toString() || '-', h.userName, h.userRole, format(new Date(h.createdAt), 'dd-MM-yyyy'), format(new Date(h.createdAt), 'hh:mm a')]))}
                  className={btnClass}
                >
                  <Download className="w-4 h-4" /> Download PDF
                </button>
              </div>
            </div>
            <div className="overflow-x-auto border rounded-2xl border-black/5 dark:border-white/10">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className={clsx("text-xs uppercase tracking-widest border-b whitespace-nowrap", isLight ? "text-black border-slate-200 bg-slate-50" : "text-slate-400 border-white/10 bg-black/10")}>
                    <th className="p-4 font-semibold">Medicine Name</th>
                    <th className="p-4 font-semibold">Updated Field</th>
                    <th className="p-4 font-semibold">Old Value</th>
                    <th className="p-4 font-semibold">New Value</th>
                    <th className="p-4 font-semibold">Old Pharmacy Stock</th>
                    <th className="p-4 font-semibold">New Pharmacy Stock</th>
                    <th className="p-4 font-semibold">Old Godown Stock</th>
                    <th className="p-4 font-semibold">New Godown Stock</th>
                    <th className="p-4 font-semibold">Old Total Stock</th>
                    <th className="p-4 font-semibold">New Total Stock</th>
                    <th className="p-4 font-semibold">Updated By</th>
                    <th className="p-4 font-semibold">Role</th>
                    <th className="p-4 font-semibold">Date</th>
                    <th className="p-4 font-semibold">Time</th>
                  </tr>
                </thead>
                <tbody className={clsx("text-sm", isLight ? "text-black" : "text-slate-300")}>
                  {paginatedHistory.paginatedList.map(h => (
                    <tr key={h.id} className={clsx("border-b last:border-0 whitespace-nowrap", isLight ? "border-slate-100 hover:bg-slate-50" : "border-white/5 hover:bg-white/5")}>
                      <td className="p-4 font-bold">{h.medicineName || 'N/A'}</td>
                      <td className="p-4 font-semibold text-cyan-400">{h.updatedField || h.action || 'Edit'}</td>
                      <td className="p-4 font-bold text-orange-500">{h.previousValue !== undefined ? h.previousValue : '-'}</td>
                      <td className="p-4 font-bold text-emerald-500">{h.newValue !== undefined ? h.newValue : '-'}</td>
                      <td className="p-4 font-mono">{h.oldPharmacyStock !== null && h.oldPharmacyStock !== undefined ? h.oldPharmacyStock : '-'}</td>
                      <td className="p-4 font-mono">{h.newPharmacyStock !== null && h.newPharmacyStock !== undefined ? h.newPharmacyStock : '-'}</td>
                      <td className="p-4 font-mono">{h.oldGodownStock !== null && h.oldGodownStock !== undefined ? h.oldGodownStock : '-'}</td>
                      <td className="p-4 font-mono">{h.newGodownStock !== null && h.newGodownStock !== undefined ? h.newGodownStock : '-'}</td>
                      <td className="p-4 font-mono">{h.oldTotalStock !== null && h.oldTotalStock !== undefined ? h.oldTotalStock : '-'}</td>
                      <td className="p-4 font-mono">{h.newTotalStock !== null && h.newTotalStock !== undefined ? h.newTotalStock : '-'}</td>
                      <td className="p-4 font-bold">{h.userName}</td>
                      <td className="p-4 text-xs font-semibold uppercase">{h.userRole}</td>
                      <td className="p-4 text-xs text-slate-400">{format(new Date(h.createdAt), 'dd-MM-yyyy')}</td>
                      <td className="p-4 text-xs text-slate-400">{format(new Date(h.createdAt), 'hh:mm a')}</td>
                    </tr>
                  ))}
                  {filteredHistory.length === 0 && (
                    <tr><td colSpan={14} className="p-8 text-center text-slate-500">No stock history records found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            {renderPagination(paginatedHistory.totalPages, paginatedHistory.safeCurrentPage)}
          </div>
        )}

        {activeTab === 'purchase' && (
          <div className="flex flex-col gap-6">
            {!showPurchaseForm ? (
              <div className={cardClass}>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                  <h2 className={clsx("text-xl font-bold", isLight ? "text-black" : "text-white")}>Purchase Records</h2>
                  <div className="flex flex-wrap gap-2 items-center">
                    <input type="date" value={fromDate} onChange={e=>setFromDate(e.target.value)} className={clsx(inputClass, "w-auto py-2")} title="From Date" />
                    <input type="date" value={toDate} onChange={e=>setToDate(e.target.value)} className={clsx(inputClass, "w-auto py-2")} title="To Date" />
                    {(fromDate !== '' || toDate !== '') && (
                      <button 
                        onClick={() => { setFromDate(''); setToDate(''); }} 
                        className={clsx(btnClass, "bg-slate-500 hover:bg-slate-600")}
                      >
                        All Purchases
                      </button>
                    )}
                    <button 
                      onClick={() => generatePurchaseListPDF(filteredPurchases, logoUrl || '')}
                      className={btnClass}
                    >
                      <Download className="w-4 h-4" /> PDF Download
                    </button>
                    <button onClick={() => { setEditingPurchaseId(null); setPurchaseItems([]); setShowPurchaseForm(true); }} className={btnClass}>
                      <Plus className="w-4 h-4" /> Create Purchase Entry
                    </button>
                  </div>
                </div>
                
                <div className="space-y-4">
                  {paginatedPurchases.paginatedList.map(p => (
                    <div key={p.id} className={clsx("p-4 border rounded-xl", isLight ? "border-slate-200 bg-white" : "border-white/10 bg-slate-900/40")}>
                      <div className="flex flex-col xl:flex-row justify-between items-start gap-4 border-b border-slate-500/10 pb-4 mb-4">
                        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 w-full xl:flex-1">
                          <div className="flex flex-col"><p className="text-xs text-slate-500 font-bold uppercase mb-1">Company Name</p><p className="font-bold text-sm break-words">{p.companyName || 'N/A'}</p></div>
                          <div className="flex flex-col"><p className="text-xs text-slate-500 font-bold uppercase mb-1">Invoice Number</p><p className="font-bold text-sm text-cyan-500 break-words">{p.invoiceNumber}</p></div>
                          <div className="flex flex-col"><p className="text-xs text-slate-500 font-bold uppercase mb-1">Received Date</p><p className="font-medium text-sm">{format(new Date(p.receivedDate), 'dd MMM yyyy')}</p></div>
                          <div className="flex flex-col"><p className="text-xs text-slate-500 font-bold uppercase mb-1">Received Time</p><p className="font-medium text-sm">{((t) => { if (!t) return 'N/A'; const [h, m] = t.split(':'); const date = new Date(); date.setHours(parseInt(h, 10)); date.setMinutes(parseInt(m, 10)); return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }); })(p.receivedTime)}</p></div>
                          <div className="flex flex-col"><p className="text-xs text-slate-500 font-bold uppercase mb-1">Delivered By</p><p className="font-medium text-sm break-words">{p.deliveredBy || 'N/A'}</p></div>
                        </div>
                        <div className="flex flex-wrap sm:flex-nowrap gap-2 w-full xl:w-auto mt-2 xl:mt-0">
                          <button onClick={() => generatePurchasePDF(p, logoUrl || '')} className={clsx(btnClass, "flex-1 sm:flex-none justify-center px-4 py-2 text-xs bg-cyan-500/10 text-cyan-500 hover:bg-cyan-500/20")}>
                            <Download className="w-3.5 h-3.5" /> PDF
                          </button>
                          {role === 'admin' && (
                            <>
                              <button onClick={() => handleEditPurchase(p)} className={clsx(editBtnClass, "flex-1 sm:flex-none justify-center px-4 py-2")}>
                                <Edit className="w-3.5 h-3.5" /> Edit
                              </button>
                              <button onClick={() => handleDeletePurchase(p.id, p.invoiceNumber)} className={clsx(dangerBtnClass, "flex-1 sm:flex-none justify-center px-4 py-2")}>
                                <Trash2 className="w-3.5 h-3.5" /> Delete
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                      
                      <div className="pt-2 overflow-x-auto">
                        <h4 className="text-xs font-bold uppercase mb-2 text-slate-400">Medicine Details</h4>
                        <table className="w-full text-left text-xs whitespace-nowrap">
                          <thead>
                            <tr className="border-b border-slate-500/20 uppercase tracking-widest text-slate-500">
                              <th className="py-2 pr-4">Medicine Name</th>
                              <th className="py-2 pr-4">Type</th>
                              <th className="py-2 pr-4">Pack</th>
                              <th className="py-2 pr-4">Quantity</th>
                              <th className="py-2 pr-4">MRP</th>
                              <th className="py-2 pr-4">Product Amount</th>
                            </tr>
                          </thead>
                          <tbody>
                            {p.items?.map((i: any) => (
                              <tr key={i.id} className="border-b border-slate-500/10 last:border-0">
                                <td className="py-2 pr-4 font-bold">{i.medicineName}</td>
                                <td className="py-2 pr-4">{i.medicineType}</td>
                                <td className="py-2 pr-4">{i.pack || 'N/A'}</td>
                                <td className="py-2 pr-4 font-bold text-orange-400">{i.quantity}</td>
                                <td className="py-2 pr-4">₹{parseFloat(i.mrp || i.unitPrice || '0').toFixed(2)}</td>
                                <td className="py-2 pr-4 font-bold">₹{parseFloat(i.totalPrice || '0').toFixed(2)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <div className="flex justify-end pt-4 border-t border-slate-500/10 mt-2">
                        <p className="text-sm font-bold">Grand Total: <span className="text-emerald-500">₹{parseFloat(p.totalAmount || '0').toFixed(2)}</span></p>
                      </div>
                    </div>
                  ))}
                  {filteredPurchases.length === 0 && (
                    <div className="text-center p-8 text-slate-500">No purchases found.</div>
                  )}
                </div>
            {renderPagination(paginatedPurchases.totalPages, paginatedPurchases.safeCurrentPage)}
              </div>
            ) : (
              <div className={cardClass}>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
                  <h2 className={clsx("text-xl font-bold", isLight ? "text-black" : "text-white")}>
                    {editingPurchaseId ? 'Edit Purchase Entry' : 'Create Purchase Entry'}
                  </h2>
                  <button onClick={() => { setShowPurchaseForm(false); setEditingPurchaseId(null); }} className={clsx("w-full sm:w-auto px-4 py-3 sm:py-2 rounded-xl text-sm font-bold border text-center", isLight ? "border-slate-300 text-black hover:bg-slate-50" : "border-slate-700 text-slate-300 hover:bg-slate-800")}>
                    Back to List
                  </button>
                </div>
                
                <form onSubmit={handleSavePurchase} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div><label className={labelClass}>Company Name</label><input value={companyName} onChange={e=>setCompanyName(e.target.value)} className={inputClass} /></div>
                    <div><label className={labelClass}>Received Date</label><input required type="date" value={receivedDate} onChange={e=>setReceivedDate(e.target.value)} className={inputClass} /></div>
                    <div><label className={labelClass}>Received Time</label><input required type="time" value={receivedTime} onChange={e=>setReceivedTime(e.target.value)} className={inputClass} /></div>
                    <div><label className={labelClass}>Delivered By</label><input required value={deliveredBy} onChange={e=>setDeliveredBy(e.target.value)} className={inputClass} /></div>
                    <div><label className={labelClass}>Invoice Number</label><input required value={invoiceNumber} onChange={e=>setInvoiceNumber(e.target.value)} className={inputClass} /></div>
                  </div>

                  <div className="p-4 rounded-xl border border-dashed border-cyan-500/50 bg-cyan-500/5">
                    <h3 className="font-bold mb-4 text-cyan-500">Add Medicine Details</h3>
                    <div className="grid grid-cols-1 md:grid-cols-8 gap-2 items-end">
                      <div className="md:col-span-2">
                        <label className="block text-xs uppercase font-bold text-slate-500 mb-1">Medicine Name</label>
                        <input value={pMedName} onChange={e=>setPMedName(e.target.value)} className={inputClass} placeholder="Name" />
                      </div>
                      <div>
                        <label className="block text-xs uppercase font-bold text-slate-500 mb-1">Type</label>
                        <select value={pMedType} onChange={e=>setPMedType(e.target.value)} className={inputClass}>
                          {['Tablet', 'Syrup', 'Injection', 'Capsule', 'Drops', 'Cream', 'Ointment', 'Powder', 'Soap', 'Others'].map(t => (
                            <option key={t} value={t}>{t}</option>
                          ))}
                        </select>
                        {pMedType === 'Others' && (
                          <input 
                            value={pMedTypeOther} 
                            onChange={e=>setPMedTypeOther(e.target.value)} 
                            className={clsx(inputClass, "mt-2")} 
                            placeholder="Enter custom type" 
                          />
                        )}
                      </div>
                      <div>
                        <label className="block text-xs uppercase font-bold text-slate-500 mb-1">Pack</label>
                        <input value={pMedPack} onChange={e=>setPMedPack(e.target.value)} className={inputClass} placeholder="e.g. 10s" />
                      </div>
                      <div>
                        <label className="block text-xs uppercase font-bold text-slate-500 mb-1">Quantity</label>
                        <input type="number" value={pMedQty} onChange={e=>setPMedQty(e.target.value)} className={inputClass} placeholder="Qty" />
                      </div>
                      <div>
                        <label className="block text-xs uppercase font-bold text-slate-500 mb-1">Expiry Date</label>
                        <input type="date" value={pMedExpiry} onChange={e=>setPMedExpiry(e.target.value)} className={inputClass} />
                      </div>
                      <div>
                        <label className="block text-xs uppercase font-bold text-slate-500 mb-1">Product Amount (₹)</label>
                        <input type="number" step="0.01" value={pMedPrice} onChange={e=>setPMedPrice(e.target.value)} className={inputClass} placeholder="Amount" />
                      </div>
                      <div>
                        <label className="block text-xs uppercase font-bold text-slate-500 mb-1">MRP (₹)</label>
                        <input type="number" step="0.01" value={pMedMrp} onChange={e=>setPMedMrp(e.target.value)} className={inputClass} placeholder="MRP" />
                      </div>
                      <div className="md:col-span-8 flex justify-end mt-2">
                        <button type="button" onClick={handleAddPurchaseItem} className={btnClass}>
                          <Plus className="w-4 h-4" /> Add Item
                        </button>
                      </div>
                    </div>

                    {purchaseItems.length > 0 && (
                      <>
                        <div className="mt-6 border border-white/10 rounded-xl overflow-x-auto">
                          <table className="w-full text-left text-sm whitespace-nowrap">
                            <thead className="bg-black/20 text-xs uppercase tracking-widest text-slate-400">
                              <tr>
                                <th className="p-3">S.No</th>
                                <th className="p-3">Medicine Name</th>
                                <th className="p-3">Medicine Type</th>
                                <th className="p-3">Pack</th>
                                <th className="p-3">Quantity</th>
                                <th className="p-3">Expiry Date</th>
                                <th className="p-3">MRP</th>
                                <th className="p-3">Product Amount</th>
                                <th className="p-3"></th>
                              </tr>
                            </thead>
                            <tbody>
                              {purchaseItems.map((item, idx) => (
                                <tr key={idx} className="border-t border-white/10">
                                  <td className="p-3 font-bold">{idx + 1}</td>
                                  <td className="p-3 font-bold">{item.medicineName}</td>
                                  <td className="p-3">{item.medicineType}</td>
                                  <td className="p-3">{item.pack || 'N/A'}</td>
                                  <td className="p-3">{item.quantity}</td>
                                  <td className="p-3">{item.expiryDate ? format(new Date(item.expiryDate), 'dd MMM yyyy') : 'N/A'}</td>
                                  <td className="p-3">₹{item.mrp?.toFixed(2) || '0.00'}</td>
                                  <td className="p-3 font-bold">₹{item.totalPrice.toFixed(2)}</td>
                                  <td className="p-3 text-right">
                                    <button type="button" onClick={() => handleEditPurchaseItem(idx)} className="text-blue-400 p-1 hover:bg-blue-400/10 rounded mr-2" title="Edit Item">
                                      <Edit className="w-4 h-4" />
                                    </button>
                                    <button type="button" onClick={() => handleRemovePurchaseItem(idx)} className="text-red-400 p-1 hover:bg-red-400/10 rounded" title="Delete Item">
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        
                        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-4">
                            <div>
                              <label className="block text-xs uppercase font-bold text-slate-500 mb-1">GST Amount (₹)</label>
                              <input 
                                type="number" 
                                min="0"
                                step="0.01" 
                                value={gstAmount} 
                                onChange={e=>setGstAmount(e.target.value)} 
                                className={inputClass} 
                                placeholder="0.00" 
                              />
                            </div>
                            <div>
                              <label className="block text-xs uppercase font-bold text-slate-500 mb-1">Discount Amount (₹)</label>
                              <input 
                                type="number" 
                                min="0"
                                step="0.01" 
                                value={discountAmount} 
                                onChange={e=>setDiscountAmount(e.target.value)} 
                                className={inputClass} 
                                placeholder="0.00" 
                              />
                            </div>
                          </div>
                          
                          <div className={clsx("p-4 rounded-xl space-y-2 border", isLight ? "bg-slate-50 border-slate-200" : "bg-slate-800/50 border-white/10")}>
                            <h4 className="text-sm font-bold uppercase text-slate-500 mb-4">Purchase Summary</h4>
                            <div className="flex justify-between items-center text-sm">
                              <span className="text-slate-500">Product Subtotal</span>
                              <span className="font-bold">₹{purchaseItems.reduce((sum, item) => sum + item.totalPrice, 0).toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between items-center text-sm">
                              <span className="text-slate-500">GST Amount</span>
                              <span className="font-bold text-emerald-500">+ ₹{(parseFloat(gstAmount) || 0).toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between items-center text-sm">
                              <span className="text-slate-500">Discount Amount</span>
                              <span className="font-bold text-rose-500">- ₹{(parseFloat(discountAmount) || 0).toFixed(2)}</span>
                            </div>
                            <div className="pt-2 mt-2 border-t border-slate-500/20 flex justify-between items-center">
                              <span className="font-bold">Total Amount</span>
                              <span className="text-xl font-black text-emerald-500">
                                ₹{Math.max(0, purchaseItems.reduce((sum, item) => sum + item.totalPrice, 0) + (parseFloat(gstAmount) || 0) - (parseFloat(discountAmount) || 0)).toFixed(2)}
                              </span>
                            </div>
                          </div>
                        </div>
                      </>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row justify-end items-center pt-6 border-t border-white/10 gap-4">
                    <button type="submit" disabled={isLoading || purchaseItems.length === 0} className={clsx(btnClass, "w-full sm:w-auto px-8 py-3 text-lg")}>
                      {isLoading ? 'Saving...' : editingPurchaseId ? 'Update Purchase Entry' : 'Save Purchase Entry'}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ==================== ADD STOCK MODAL ==================== */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className={clsx("w-full max-w-lg rounded-3xl p-6 shadow-2xl border relative animate-in fade-in zoom-in duration-200", isLight ? "bg-white border-slate-200 text-slate-900" : "bg-slate-900 border-white/10 text-white")}>
            <h3 className="text-2xl font-bold font-display mb-4">Add Medicine Stock</h3>
            <form onSubmit={handleSaveAddStock} className="space-y-4">
              <div>
                <label className={labelClass}>Medicine Name</label>
                <input required value={medName} onChange={e=>setMedName(e.target.value)} className={inputClass} placeholder="Enter medicine name" />
              </div>
              <div>
                <label className={labelClass}>Category / Type</label>
                <select value={medType} onChange={e=>setMedType(e.target.value)} className={inputClass}>
                  {['Tablet', 'Syrup', 'Injection', 'Capsule', 'Drops', 'Cream', 'Ointment', 'Powder', 'Soap', 'Others'].map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Pharmacy Stock Qty</label>
                  <input required type="number" value={medStock} onChange={e=>setMedStock(e.target.value)} className={inputClass} placeholder="0" />
                </div>
                <div>
                  <label className={labelClass}>Godown Stock Qty</label>
                  <input required type="number" value={medGodownStock} onChange={e=>setMedGodownStock(e.target.value)} className={inputClass} placeholder="0" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>MRP Price (₹)</label>
                  <input required type="number" step="0.01" value={medPrice} onChange={e=>setMedPrice(e.target.value)} className={inputClass} placeholder="0.00" />
                </div>
                <div>
                  <label className={labelClass}>Expiry Date</label>
                  <input type="date" value={medExpiry} onChange={e=>setMedExpiry(e.target.value)} className={inputClass} />
                </div>
              </div>
              <div className="flex flex-col sm:flex-row justify-end gap-3 pt-4">
                <button type="button" onClick={() => setShowAddModal(false)} className={clsx("w-full sm:w-auto px-4 py-3 sm:py-2 rounded-xl text-sm font-bold border text-center", isLight ? "border-slate-300 text-black hover:bg-slate-100" : "border-slate-700 text-slate-300 hover:bg-slate-800")}>
                  Cancel
                </button>
                <button type="submit" disabled={isLoading} className={clsx(btnClass, "w-full sm:w-auto px-4 py-3 sm:py-2 text-center")}>
                  {isLoading ? 'Creating...' : 'Add Stock Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== EDIT STOCK MODAL ==================== */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className={clsx("w-full max-w-lg rounded-3xl p-6 shadow-2xl border relative animate-in fade-in zoom-in duration-200", isLight ? "bg-white border-slate-200 text-slate-900" : "bg-slate-900 border-white/10 text-white")}>
            <h3 className="text-2xl font-bold font-display mb-4">Edit Stock Record</h3>
            <form onSubmit={handleSaveEditStock} className="space-y-4">
              <div>
                <label className={labelClass}>Medicine Name</label>
                <input required value={medName} onChange={e=>setMedName(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Category / Type</label>
                <select value={medType} onChange={e=>setMedType(e.target.value)} className={inputClass}>
                  {['Tablet', 'Syrup', 'Injection', 'Capsule', 'Drops', 'Cream', 'Ointment', 'Powder', 'Soap', 'Others'].map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Pharmacy Stock Qty</label>
                  <input required type="number" value={medStock} onChange={e=>setMedStock(e.target.value)} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Godown Stock Qty</label>
                  <input required type="number" value={medGodownStock} onChange={e=>setMedGodownStock(e.target.value)} className={inputClass} />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>MRP Price (₹)</label>
                  <input required type="number" step="0.01" value={medPrice} onChange={e=>setMedPrice(e.target.value)} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Expiry Date</label>
                  <input type="date" value={medExpiry} onChange={e=>setMedExpiry(e.target.value)} className={inputClass} />
                </div>
              </div>
              <div className="flex flex-col sm:flex-row justify-end gap-3 pt-4">
                <button type="button" onClick={() => setShowEditModal(false)} className={clsx("w-full sm:w-auto px-4 py-3 sm:py-2 rounded-xl text-sm font-bold border text-center", isLight ? "border-slate-300 text-black hover:bg-slate-100" : "border-slate-700 text-slate-300 hover:bg-slate-800")}>
                  Cancel
                </button>
                <button type="submit" disabled={isLoading} className={clsx(btnClass, "w-full sm:w-auto px-4 py-3 sm:py-2 text-center")}>
                  {isLoading ? 'Saving...' : 'Save Stock Details'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
