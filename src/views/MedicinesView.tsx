import React, { useState, useEffect, useMemo, useCallback, useDeferredValue } from 'react';
import { Plus, Search, Trash2, Edit, Save, X, AlertCircle, RefreshCw, Download } from 'lucide-react';
import { clsx } from 'clsx';
import type { Theme } from '../types';
import { getThemeClasses } from '../utils/theme';
import { useRealtimeUpdates } from '../hooks/useRealtimeUpdates';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format } from 'date-fns';
import { drawPdfHeader } from '../utils/pdfGenerator';
import { useTheme } from '../context/ThemeContext';

interface MedicinesViewProps {
  theme: Theme;
  role?: string;
  user?: any;
}

export function MedicinesView({ theme, role, user }: MedicinesViewProps) {
  const isLight = theme === 'white';
  const themeStyles = getThemeClasses(theme);
  const { logoUrl } = useTheme();
  
  const [activeTab, setActiveTab] = useState<'list' | 'add'>('list');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [medicinesList, setMedicinesList] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  
  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);

  // Inline edit state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');
  const [editType, setEditType] = useState('Tablet');
  const [editExpiry, setEditExpiry] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editStock, setEditStock] = useState('');
  const [editGodownStock, setEditGodownStock] = useState('');
  const [editCustomType, setEditCustomType] = useState('');

  // Add form fields
  const [addName, setAddName] = useState('');
  const [addType, setAddType] = useState('Tablet');
  const [addCustomType, setAddCustomType] = useState('');
  const [addExpiry, setAddExpiry] = useState('');
  const [addPrice, setAddPrice] = useState('');
  const [addStock, setAddStock] = useState('');
  const [addGodownStock, setAddGodownStock] = useState('');
  const [addSuccessMessage, setAddSuccessMessage] = useState<string | null>(null);

  // Category filter
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const medicineTypes = useMemo(() => ['Tablet', 'Syrup', 'Injection', 'Capsule', 'Drops', 'Cream', 'Ointment', 'Powder', 'Soap', 'Others', 'Fees'], []);

  const inputClass = clsx(
    "w-full rounded-xl px-4 py-3 text-sm focus:outline-none transition-colors border",
    isLight ? "bg-white/80 border-slate-200 text-black placeholder:text-slate-400 focus:border-cyan-500/50" 
            : "bg-slate-900/50 border-white/10 text-white placeholder:text-slate-600 focus:border-cyan-500/50"
  );
  
  const labelClass = clsx("block text-[10px] font-bold uppercase tracking-wider mb-2 ml-1", 
    isLight ? "text-black" : "text-slate-400"
  );

  // Sync / fetch medicine collection from DB
  const fetchMedicines = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const response = await fetch('/api/medicines');
      if (!response.ok) {
        throw new Error("Could not fetch list of medicines.");
      }
      const data = await response.json();
      setMedicinesList(data);
    } catch (err: any) {
      setErrorMessage(err.message || "An error occurred while loading medicines.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMedicines();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Supabase Realtime synchronization
  useRealtimeUpdates(['medicines'], () => {
    fetch('/api/medicines')
      .then(res => res.json())
      .then(data => {
         if (Array.isArray(data)) setMedicinesList(data);
      })
      .catch(() => {});
  });

  // Submit new medicine entry
  const handleAddMedicine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMessage(null);
    setAddSuccessMessage(null);

    const nameToCheck = addName.trim().toLowerCase();
    if (medicinesList.some(m => m.medicineName.toLowerCase() === nameToCheck)) {
      setErrorMessage("A medicine/fee with this exact name already exists.");
      return;
    }

    if (addType === 'Fees') {
      if (!addName.trim() || !addPrice) {
        setErrorMessage("Please fill down all mandatory fields.");
        return;
      }
    } else {
      if (!addName.trim() || !addExpiry || !addPrice || !addStock || !addGodownStock) {
        setErrorMessage("Please fill down all mandatory fields.");
        return;
      }
    }

    try {
      setIsSubmitting(true);
      const finalAddType = addType === 'Others' ? addCustomType : addType;
      const response = await fetch('/api/medicines', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: addName,
          type: finalAddType,
          expiry: addType === 'Fees' ? '2099-12-31' : addExpiry,
          price: parseFloat(addPrice),
          stock: addType === 'Fees' ? 0 : parseInt(addStock, 10),
          godownStock: addType === 'Fees' ? 0 : parseInt(addGodownStock, 10),
          createdBy: user?.id,
          user: user
        })
      });

      if (!response.ok) {
        throw new Error("Unable to create medicine entry.");
      }

      setAddSuccessMessage("Medicine added successfully.");
      setAddName('');
      setAddType('Tablet');
      setAddCustomType('');
      setAddExpiry('');
      setAddPrice('');
      setAddStock('');
      setAddGodownStock('');

      await fetchMedicines();
      setTimeout(() => setAddSuccessMessage(null), 4000);
    } catch (err: any) {
      setErrorMessage("Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Turn on inline edits
  const handleStartEditing = (med: any) => {
    setEditingId(med.id);
    setEditName(med.medicineName);
    if (medicineTypes.includes(med.medicineType)) {
      setEditType(med.medicineType || 'Tablet');
      setEditCustomType('');
    } else {
      setEditType('Others');
      setEditCustomType(med.medicineType || '');
    }
    // Format date string to YYYY-MM-DD
    const isoDate = med.expiryDate ? format(new Date(med.expiryDate), 'yyyy-MM-dd') : '';
    setEditExpiry(isoDate);
    setEditPrice(parseFloat(med.mrpPrice).toString());
    setEditStock(med.stockQuantity.toString());
    setEditGodownStock((med.godownStock || 0).toString());
  };

  // Save inline modifications
  const handleSaveEdit = async (mId: number) => {
    if (isSubmitting) return;
    setErrorMessage(null);

    const nameToCheck = editName.trim().toLowerCase();
    if (medicinesList.some(m => m.id !== mId && m.medicineName.toLowerCase() === nameToCheck)) {
      setErrorMessage("Another medicine/fee with this exact name already exists.");
      return;
    }

    const parsedStock = parseInt(editStock, 10);
    const parsedGodownStock = parseInt(editGodownStock, 10);
    const parsedPrice = parseFloat(editPrice);

    if (editType !== 'Fees' && (parsedStock < 0 || parsedGodownStock < 0)) {
      setErrorMessage("Stock values cannot be negative.");
      return;
    }

    if (parsedPrice < 0) {
      setErrorMessage("Price cannot be negative.");
      return;
    }

    try {
      setIsSubmitting(true);
      const finalEditType = editType === 'Others' ? editCustomType : editType;
      
      const response = await fetch(`/api/medicines/${mId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          medicineName: editName.trim(),
          medicineType: finalEditType.trim(),
          expiryDate: editType === 'Fees' ? '2099-12-31' : editExpiry,
          mrpPrice: parsedPrice,
          stockQuantity: editType === 'Fees' ? 0 : parsedStock,
          godownStock: editType === 'Fees' ? 0 : parsedGodownStock,
          user: user
        })
      });

      if (!response.ok) {
        throw new Error("Modification save request failed on server.");
      }

      setEditingId(null);
      await fetchMedicines();
      setAddSuccessMessage("Medicine and stock updated successfully.");
      setTimeout(() => setAddSuccessMessage(null), 4000);
    } catch (err: any) {
      setErrorMessage("Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete medicine transaction
  const handleDeleteMedicine = async (mId: number, name: string) => {
    const confirm = window.confirm(`Are you certain you wish to purge "${name}" from pharmacy listings and central billing logs?`);
    if (!confirm) return;

    setErrorMessage(null);
    try {
      const queryParams = `?userId=${user?.id || ''}&userName=${encodeURIComponent(user?.fullName || '')}&userRole=${user?.role || ''}`;
      const response = await fetch(`/api/medicines/${mId}${queryParams}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error("Could not process deletion query.");
      }

      await fetchMedicines();
    } catch (err: any) {
      setErrorMessage("Something went wrong. Please try again.");
    }
  };

  // Filter list with query
  const filteredMedicinesList = useMemo(() => medicinesList.filter(m => {
    const matchesSearch = (m.medicineName || '').toLowerCase().includes((deferredSearchQuery || '').toLowerCase());
    let matchesCategory = true;
    if (selectedCategory !== 'All') {
      if (selectedCategory === 'Others') {
        matchesCategory = !medicineTypes.filter(t => t !== 'Others').includes(m.medicineType);
      } else {
        matchesCategory = m.medicineType === selectedCategory;
      }
    }
    return matchesSearch && matchesCategory;
  }), [medicinesList, deferredSearchQuery, selectedCategory, medicineTypes]);

  // Pagination logic
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Reset to page 1 when search or category changes
  useEffect(() => {
    setCurrentPage(1);
  }, [deferredSearchQuery, selectedCategory]);

  const totalPages = Math.ceil(filteredMedicinesList.length / itemsPerPage);

  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  const paginatedMedicines = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredMedicinesList.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredMedicinesList, currentPage]);

  const handleDownloadPDF = async () => {
    const doc = new jsPDF({ compress: true });
    
    let startY = await drawPdfHeader(doc, logoUrl || '');
    
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    const title = selectedCategory === 'All' ? 'All Medicines' : `${selectedCategory} List`;
    doc.text(title, 14, startY);
    
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`Generated on: ${format(new Date(), 'dd MMM yyyy, hh:mm a')}`, 14, startY + 6);
    startY += 12;

    if (selectedCategory === 'Fees') {
      const tableData = filteredMedicinesList.map(m => [
        m.medicineName,
        `Rs. ${parseFloat(m.mrpPrice).toFixed(2)}`
      ]);

      autoTable(doc, {
        startY,
        head: [['Fee Name', 'Fee Amount']],
        body: tableData,
        theme: 'grid',
        styles: { fontSize: 9, cellPadding: 3 },
        headStyles: { fillColor: [15, 23, 42], textColor: 255, fontStyle: 'bold' }
      });
    } else {
      const tableData = filteredMedicinesList.map(m => [
        m.medicineName,
        m.medicineType === 'Fees' ? '-' : m.stockQuantity.toString(),
        m.medicineType === 'Fees' ? '-' : (m.expiryDate ? format(new Date(m.expiryDate), 'dd MMM yyyy') : 'N/A'),
        `Rs. ${parseFloat(m.mrpPrice).toFixed(2)}`
      ]);

      autoTable(doc, {
        startY,
        head: [['Medicine Name', 'Quantity', 'Expiry Date', 'Amount']],
        body: tableData,
        theme: 'grid',
        styles: { fontSize: 9, cellPadding: 3 },
        headStyles: { fillColor: [15, 23, 42], textColor: 255, fontStyle: 'bold' }
      });
    }

    doc.save(`${selectedCategory.toLowerCase()}_list.pdf`);
  };

  return (
    <div className="flex flex-col gap-6 lg:gap-8 h-full">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className={clsx("text-3xl font-display font-bold tracking-tight", isLight ? "text-black" : "text-white")}>Medicine Inventory</h2>
          <p className={clsx("text-sm mt-1", isLight ? "text-black" : "text-slate-400")}>Manage clinic pharmacy stock and prices in real-time</p>
        </div>
        
        <div className="flex items-center gap-4">
          <button 
            onClick={fetchMedicines}
            className={clsx("p-2 rounded-xl border transition-colors", 
              isLight ? "border-slate-200 text-black hover:bg-slate-100" : "border-white/10 text-slate-300 hover:bg-white/5"
            )}
          >
            <RefreshCw className={clsx("w-4 h-4", isLoading && "animate-spin")} />
          </button>

          <div className={clsx("flex p-1 rounded-xl border", isLight ? "bg-slate-100/80 border-slate-200" : "bg-black/20 border-white/5")}>
            <button 
              onClick={() => { setActiveTab('list'); setAddSuccessMessage(null); }}
              className={clsx("px-4 py-2 rounded-lg text-sm font-medium transition-all", 
                activeTab === 'list' 
                  ? (isLight ? "bg-white shadow text-black" : "bg-slate-800 text-white") 
                  : (isLight ? "text-black hover:text-black" : "text-slate-400 hover:text-white")
              )}
            >
              All Medicines
            </button>
            <button 
              onClick={() => setActiveTab('add')}
              className={clsx("px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2", 
                activeTab === 'add' 
                  ? (isLight ? "bg-white shadow text-black" : "bg-slate-800 text-white") 
                  : (isLight ? "text-black hover:text-black" : "text-slate-400 hover:text-white")
              )}
            >
              <Plus className="w-4 h-4" /> Add New
            </button>
          </div>
        </div>
      </div>

      {errorMessage && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-sm flex items-center gap-2">
          <AlertCircle className="w-5 h-5 animate-bounce" /> {errorMessage}
        </div>
      )}

      {addSuccessMessage && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5" /> {addSuccessMessage}
        </div>
      )}

      {activeTab === 'add' && (
        <div className={clsx("p-4 sm:p-6 max-w-2xl rounded-3xl border backdrop-blur-xl", 
          isLight ? "bg-white border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
        )}>
          <h3 className={clsx("text-xl font-bold font-display mb-6", isLight ? "text-black" : "text-white")}>Add New Medicine</h3>
          
          <form onSubmit={handleAddMedicine} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className={labelClass}>{addType === 'Fees' ? 'Fee Name' : 'Medicine Name'}</label>
                <input 
                  type="text" 
                  value={addName}
                  onChange={(e) => setAddName(e.target.value)}
                  placeholder={addType === 'Fees' ? "e.g. Consultation Fee" : "e.g. Paracetamol 500mg"} 
                  className={inputClass} 
                />
              </div>
              <div>
                <label className={labelClass}>Type</label>
                <select 
                  value={addType}
                  onChange={(e) => setAddType(e.target.value)}
                  className={inputClass}
                >
                  {medicineTypes.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
                {addType === 'Others' && (
                  <input 
                    type="text" 
                    value={addCustomType}
                    onChange={(e) => setAddCustomType(e.target.value)}
                    placeholder="Enter custom type" 
                    className={clsx(inputClass, "mt-2")} 
                  />
                )}
              </div>
              {addType !== 'Fees' && (
                <div>
                  <label className={labelClass}>Expiry Date</label>
                  <input 
                    type="date" 
                    value={addExpiry}
                    onChange={(e) => setAddExpiry(e.target.value)}
                    className={inputClass} 
                  />
                </div>
              )}
              <div>
                <label className={labelClass}>{addType === 'Fees' ? 'Fee Amount (₹)' : 'Amount / Selling Price (₹)'}</label>
                <input 
                  type="number" 
                  value={addPrice}
                  onChange={(e) => setAddPrice(e.target.value)}
                  placeholder="0.00" 
                  step="0.01" 
                  className={inputClass} 
                />
              </div>
              {addType !== 'Fees' && (
                <>
                  <div>
                    <label className={labelClass}>Quantity (Pharmacy Stock)</label>
                    <input 
                      type="number" 
                      value={addStock}
                      onChange={(e) => setAddStock(e.target.value)}
                      placeholder="Pharmacy stock count" 
                      className={inputClass} 
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Godown Stock (Units)</label>
                    <input 
                      type="number" 
                      value={addGodownStock}
                      onChange={(e) => setAddGodownStock(e.target.value)}
                      placeholder="Godown stock count" 
                      className={inputClass} 
                    />
                  </div>
                </>
              )}
            </div>
            
            <div className="pt-4 flex flex-col sm:flex-row gap-4 border-t border-white/5">
              <button type="submit" disabled={isSubmitting} className={clsx("w-full sm:w-auto px-6 py-3 rounded-xl font-bold transition-all duration-300 shadow-lg active:scale-95 text-center", 
                themeStyles.primaryBg + " shadow-md", isSubmitting && "opacity-50 cursor-not-allowed"
              )}>
                {isSubmitting ? 'Saving...' : 'Save Medicine & Sync'}
              </button>
              <button 
                type="button" 
                disabled={isSubmitting}
                onClick={() => {
                  setAddName('');
                  setAddType('Tablet');
                  setAddExpiry('');
                  setAddPrice('');
                  setAddStock('');
                  setAddGodownStock('');
                }}
                className={clsx("w-full sm:w-auto px-6 py-3 rounded-xl font-bold transition-colors text-center", 
                  isLight ? "bg-slate-100 hover:bg-slate-200 text-black" : "bg-white/10 hover:bg-white/20 text-white"
                )}
              >
                Reset
              </button>
            </div>
          </form>
        </div>
      )}

      {activeTab === 'list' && (
        <div className={clsx("p-6 rounded-3xl border backdrop-blur-xl flex flex-col h-full", 
          isLight ? "bg-white border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
        )}>
          
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
            <div className="w-full max-w-xs">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className={clsx(
                  "w-full px-4 py-2.5 rounded-full border text-sm focus:outline-none transition-all font-semibold appearance-none cursor-pointer",
                  isLight 
                    ? "bg-white/60 border-white/80 shadow-slate-200/50 text-slate-800" 
                    : "bg-slate-900/50 border-white/10 text-white"
                )}
              >
                <option value="All">All Types</option>
                {medicineTypes.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div className={clsx("flex items-center gap-2 px-4 py-2.5 rounded-full border w-full max-w-sm",
              isLight ? "bg-white border-white/80 shadow-slate-200/50" : "bg-slate-900/50 border-white/10"
            )}>
              <Search className={clsx("w-4 h-4", isLight ? "text-slate-400" : "text-black")} />
              <input 
                type="text" 
                placeholder="Search medicines by name..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={clsx("bg-transparent text-sm w-full focus:outline-none", 
                  isLight ? "text-black placeholder:text-slate-400" : "text-white placeholder:text-black"
                )} 
              />
            </div>
            
            <button
              onClick={handleDownloadPDF}
              className={clsx("flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold transition-all border shadow-sm",
                isLight 
                  ? "bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:text-cyan-600" 
                  : "bg-slate-800 text-white border-white/10 hover:bg-slate-700 hover:text-cyan-400"
              )}
            >
              <Download className="w-4 h-4" />
              Download PDF
            </button>
          </div>
          
          <div className="hidden md:block overflow-x-auto border border-white/5 rounded-2xl">
            <table className="w-full text-left border-collapse min-w-[800px]">
              <thead>
                <tr className={clsx("text-xs uppercase tracking-wider border-b bg-black/10", isLight ? "text-black border-slate-200 bg-slate-50" : "text-slate-400 border-white/10")}>
                  <th className="py-3 px-4 font-semibold">Medicine Name</th>
                  <th className="py-3 px-4 font-semibold">Type</th>
                  <th className="py-3 px-4 font-semibold">Expiry Date</th>
                  <th className="py-3 px-4 font-semibold">MRP Price (₹)</th>
                  <th className="py-3 px-4 font-semibold">Pharmacy Stock</th>
                  <th className="py-3 px-4 font-semibold">Godown Stock</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className={clsx("text-sm divide-y", isLight ? "text-black divide-slate-100" : "text-slate-300 divide-white/5")}>
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-500">Syncing index...</td>
                  </tr>
                ) : (
                  paginatedMedicines.map((med) => (
                    <tr key={med.id} className={clsx("transition-colors group", isLight ? "hover:bg-slate-50" : "hover:bg-white/5")}>
                      {editingId === med.id ? (
                        <>
                          <td className="py-3 px-4">
                            <input 
                              type="text" 
                              value={editName} 
                              onChange={(e) => setEditName(e.target.value)}
                              className={inputClass} 
                              style={{padding: '8px 12px'}}
                            />
                          </td>
                          <td className="py-3 px-4">
                            <select 
                              value={editType} 
                              onChange={(e) => setEditType(e.target.value)}
                              className={inputClass} 
                              style={{padding: '8px 12px'}}
                            >
                              {medicineTypes.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                            {editType === 'Others' && (
                              <input 
                                type="text"
                                placeholder="Custom Type"
                                value={editCustomType}
                                onChange={(e) => setEditCustomType(e.target.value)}
                                className={clsx(inputClass, "mt-1")}
                                style={{padding: '8px 12px'}}
                              />
                            )}
                          </td>
                          <td className="py-3 px-4">
                            {editType === 'Fees' ? '-' : (
                              <input 
                                type="date" 
                                value={editExpiry} 
                                onChange={(e) => setEditExpiry(e.target.value)}
                                className={inputClass} 
                                style={{padding: '8px 12px'}}
                              />
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <input 
                              type="number" 
                              step="0.01"
                              value={editPrice} 
                              onChange={(e) => setEditPrice(e.target.value)}
                              className={inputClass} 
                              style={{padding: '8px 12px'}}
                            />
                          </td>
                          <td className="py-3 px-4">
                            {editType === 'Fees' ? '-' : (
                              <input 
                                type="number" 
                                value={editStock} 
                                onChange={(e) => setEditStock(e.target.value)}
                                className={inputClass} 
                                style={{padding: '8px 12px'}}
                              />
                            )}
                          </td>
                          <td className="py-3 px-4">
                            {editType === 'Fees' ? '-' : (
                              <input 
                                type="number" 
                                value={editGodownStock} 
                                onChange={(e) => setEditGodownStock(e.target.value)}
                                className={inputClass} 
                                style={{padding: '8px 12px'}}
                              />
                            )}
                          </td>
                          <td className="py-3 px-4 text-right flex justify-end gap-2">
                            <button 
                              onClick={() => handleSaveEdit(med.id)} 
                              disabled={isSubmitting}
                              title="Commit update"
                              className={clsx("p-2 rounded-lg", isLight ? "bg-emerald-100 text-emerald-600 hover:bg-emerald-200" : "bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30", isSubmitting && "opacity-50 cursor-not-allowed")}
                            >
                              <Save className="w-4 h-4" />
                            </button>
                            <button 
                              onClick={() => setEditingId(null)} 
                              disabled={isSubmitting}
                              title="Cancel"
                              className={clsx("p-2 rounded-lg", isLight ? "bg-slate-100 text-black hover:bg-slate-200" : "bg-white/10 text-slate-300 hover:bg-white/20", isSubmitting && "opacity-50 cursor-not-allowed")}
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="py-4 px-4 font-bold">{med.medicineName}</td>
                          <td className="py-4 px-4">{med.medicineType || 'N/A'}</td>
                          <td className="py-4 px-4 text-xs text-slate-500">{med.medicineType === 'Fees' ? '-' : (med.expiryDate ? new Date(med.expiryDate).toLocaleDateString() : 'N/A')}</td>
                          <td className="py-4 px-4 font-semibold text-cyan-400">₹{parseFloat(med.mrpPrice).toFixed(2)}</td>
                          <td className="py-4 px-4">
                            {med.medicineType === 'Fees' ? '-' : (
                              <span className={clsx("px-2.5 py-1 rounded-md text-xs font-bold", 
                                med.stockQuantity <= 0 ? "bg-red-500/20 text-red-400" : 
                                med.stockQuantity < 10 ? "bg-orange-500/20 text-orange-400" : 
                                (isLight ? "bg-emerald-100 text-emerald-700" : "bg-emerald-500/20 text-emerald-400")
                              )}>
                                {med.stockQuantity}
                              </span>
                            )}
                          </td>
                          <td className="py-4 px-4">
                            {med.medicineType === 'Fees' ? '-' : (
                              <span className={clsx("px-2.5 py-1 rounded-md text-xs font-bold", 
                                med.godownStock <= 0 ? "bg-red-500/20 text-red-400" : 
                                med.godownStock < 50 ? "bg-orange-500/20 text-orange-400" : 
                                (isLight ? "bg-cyan-100 text-cyan-700" : "bg-cyan-500/20 text-cyan-400")
                              )}>
                                {med.godownStock || 0}
                              </span>
                            )}
                          </td>
                          <td className="py-4 px-4 text-right">
                            <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              {(role === 'admin' || role === 'doctor' || role === 'nurse') && (
                                <button 
                                  onClick={() => handleStartEditing(med)}
                                  className={clsx("p-2 rounded-lg transition-colors", isLight ? "text-cyan-600 hover:bg-cyan-50" : "text-cyan-400 hover:bg-white/10")}
                                >
                                  <Edit className="w-4 h-4" />
                                </button>
                              )}
                              {(role === 'admin' || role === 'doctor') && (
                                <button 
                                  onClick={() => handleDeleteMedicine(med.id, med.medicineName)}
                                  className={clsx("p-2 rounded-lg transition-colors", isLight ? "text-rose-600 hover:bg-rose-50" : "text-rose-400 hover:bg-rose-500/10")}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        </>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Card Layout */}
          <div className="block md:hidden space-y-4">
            {isLoading ? (
              <div className="py-12 text-center text-slate-500">Syncing index...</div>
            ) : filteredMedicinesList.length === 0 ? (
              <div className="py-12 text-center text-slate-500">No medicines found.</div>
            ) : (
              paginatedMedicines.map((med) => (
                <div key={med.id} className={clsx("p-4 rounded-xl border flex flex-col gap-3", isLight ? "bg-white border-slate-200 shadow-sm" : "bg-white/5 border-white/10")}>
                  {editingId === med.id ? (
                    <div className="flex flex-col gap-3">
                      <input 
                        type="text" 
                        value={editName} 
                        onChange={(e) => setEditName(e.target.value)}
                        className={inputClass} 
                        placeholder="Medicine Name"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <select 
                          value={editType} 
                          onChange={(e) => setEditType(e.target.value)}
                          className={inputClass} 
                        >
                          {medicineTypes.map(t => <option key={t} value={t}>{t}</option>)}
                        </select>
                        <input 
                          type="number" 
                          step="0.01"
                          value={editPrice} 
                          onChange={(e) => setEditPrice(e.target.value)}
                          className={inputClass} 
                          placeholder="Price"
                        />
                      </div>
                      {editType === 'Others' && (
                        <input 
                          type="text"
                          placeholder="Custom Type"
                          value={editCustomType}
                          onChange={(e) => setEditCustomType(e.target.value)}
                          className={inputClass}
                        />
                      )}
                      {editType !== 'Fees' && (
                        <>
                          <div className="grid grid-cols-2 gap-2">
                            <input 
                              type="number" 
                              value={editStock} 
                              onChange={(e) => setEditStock(e.target.value)}
                              className={inputClass} 
                              placeholder="Pharmacy Stock"
                            />
                            <input 
                              type="number" 
                              value={editGodownStock} 
                              onChange={(e) => setEditGodownStock(e.target.value)}
                              className={inputClass} 
                              placeholder="Godown Stock"
                            />
                          </div>
                          <input 
                            type="date" 
                            value={editExpiry} 
                            onChange={(e) => setEditExpiry(e.target.value)}
                            className={inputClass} 
                          />
                        </>
                      )}
                      <div className="flex justify-end gap-2 mt-2 border-t border-white/10 pt-3">
                        <button 
                          onClick={() => setEditingId(null)} 
                          disabled={isSubmitting}
                          className={clsx("px-4 py-2 rounded-lg font-bold text-sm flex-1", isLight ? "bg-slate-100 text-black" : "bg-white/10 text-slate-300")}
                        >
                          Cancel
                        </button>
                        <button 
                          onClick={() => handleSaveEdit(med.id)} 
                          disabled={isSubmitting}
                          className={clsx("px-4 py-2 rounded-lg font-bold text-sm flex-1", isLight ? "bg-emerald-100 text-emerald-700" : "bg-emerald-500/20 text-emerald-400")}
                        >
                          {isSubmitting ? 'Updating...' : 'Update Medicine'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <h4 className="font-bold text-lg leading-tight">{med.medicineName}</h4>
                          <span className="text-sm text-slate-400">{med.medicineType || 'N/A'}</span>
                        </div>
                        <div className="font-bold text-cyan-500 text-lg">
                          ₹{parseFloat(med.mrpPrice).toFixed(2)}
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-3 gap-2 mt-2">
                        <div className="flex flex-col">
                          <span className="text-xs text-slate-400 mb-1">Expiry</span>
                          <span className="text-sm font-semibold truncate">{med.medicineType === 'Fees' ? '-' : (med.expiryDate ? new Date(med.expiryDate).toLocaleDateString() : 'N/A')}</span>
                        </div>
                        <div className="flex flex-col items-center">
                          <span className="text-xs text-slate-400 mb-1">Pharm</span>
                          {med.medicineType === 'Fees' ? '-' : (
                            <span className={clsx("px-2 py-0.5 rounded text-xs font-bold", 
                              med.stockQuantity <= 0 ? "bg-red-500/20 text-red-400" : 
                              med.stockQuantity < 10 ? "bg-orange-500/20 text-orange-400" : 
                              (isLight ? "bg-emerald-100 text-emerald-700" : "bg-emerald-500/20 text-emerald-400")
                            )}>
                              {med.stockQuantity}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-col items-center">
                          <span className="text-xs text-slate-400 mb-1">Godown</span>
                          {med.medicineType === 'Fees' ? '-' : (
                            <span className={clsx("px-2 py-0.5 rounded text-xs font-bold", 
                              med.godownStock <= 0 ? "bg-red-500/20 text-red-400" : 
                              med.godownStock < 50 ? "bg-orange-500/20 text-orange-400" : 
                              (isLight ? "bg-cyan-100 text-cyan-700" : "bg-cyan-500/20 text-cyan-400")
                            )}>
                              {med.godownStock || 0}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex justify-end gap-2 mt-2 border-t border-white/10 pt-3">
                        {(role === 'admin' || role === 'doctor' || role === 'nurse') && (
                          <button 
                            onClick={() => handleStartEditing(med)}
                            className={clsx("p-2 flex-1 flex items-center justify-center gap-2 rounded-lg font-bold text-sm transition-colors", isLight ? "bg-slate-100 text-cyan-600 hover:bg-cyan-50" : "bg-white/5 text-cyan-400 hover:bg-white/10")}
                          >
                            <Edit className="w-4 h-4" /> Edit
                          </button>
                        )}
                        {(role === 'admin' || role === 'doctor') && (
                          <button 
                            onClick={() => handleDeleteMedicine(med.id, med.medicineName)}
                            className={clsx("p-2 flex-1 flex items-center justify-center gap-2 rounded-lg font-bold text-sm transition-colors", isLight ? "bg-rose-50 text-rose-600 hover:bg-rose-100" : "bg-rose-500/10 text-rose-400 hover:bg-rose-500/20")}
                          >
                            <Trash2 className="w-4 h-4" /> Delete
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-2 mt-6">
              <button 
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className={clsx("px-4 py-2 rounded-lg font-bold text-sm transition-colors", 
                  currentPage === 1 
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
                      currentPage === i + 1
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
                disabled={currentPage === totalPages}
                className={clsx("px-4 py-2 rounded-lg font-bold text-sm transition-colors", 
                  currentPage === totalPages 
                    ? "opacity-50 cursor-not-allowed text-slate-400" 
                    : isLight ? "bg-slate-100 hover:bg-slate-200 text-black" : "bg-white/10 hover:bg-white/20 text-white"
                )}
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// Simple check-circle fallback to avoid missing icon import
function CheckCircle2(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}
