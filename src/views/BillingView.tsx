import React, { useState, useEffect } from 'react';
import { clsx } from 'clsx';
import { Search, Plus, Trash2, Printer, CheckCircle2, Edit2, FileText, AlertCircle, RefreshCw } from 'lucide-react';
import type { Theme, Role } from '../types';

interface BillingViewProps {
  theme: Theme;
  role: Role;
  user: any;
}

export function BillingView({ theme, role, user }: BillingViewProps) {
  const isLight = theme === 'light';
  
  const [tab, setTab] = useState<'add' | 'edit' | 'delete'>('add');
  const [status, setStatus] = useState<'editing' | 'success'>('editing');
  
  // Loaded database state
  const [medicinesList, setMedicinesList] = useState<any[]>([]);
  const [billsList, setBillsList] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // New bill state
  const [patientName, setPatientName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [doctorName, setDoctorName] = useState(role === 'doctor' ? (user?.fullName || 'Dr. Sulaiman') : '');
  const [searchMedicine, setSearchMedicine] = useState('');
  const [selectedItems, setSelectedItems] = useState<any[]>([]);
  const [discount, setDiscount] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'UPI'>('Cash');
  const [latestCreatedBill, setLatestCreatedBill] = useState<any>(null);

  // Editing bill state
  const [selectedBillToEdit, setSelectedBillToEdit] = useState<any | null>(null);
  const [editingItems, setEditingItems] = useState<any[]>([]);
  const [searchBillQuery, setSearchBillQuery] = useState('');
  const [searchDeleteQuery, setSearchDeleteQuery] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);

  const inputClass = clsx(
    "w-full rounded-xl px-4 py-2.5 text-sm focus:outline-none transition-colors border",
    isLight ? "bg-white/80 border-slate-200 text-slate-800 placeholder:text-slate-400 focus:border-cyan-500/50" 
            : "bg-slate-900/50 border-white/10 text-white placeholder:text-slate-600 focus:border-cyan-500/50"
  );
  
  const labelClass = clsx("block text-[10px] font-bold uppercase tracking-wider mb-2 ml-1", 
    isLight ? "text-slate-600" : "text-slate-400"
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
  }, []);

  const handleSelectItem = (med: any) => {
    // Check if stock is 0
    if (med.stockQuantity <= 0) {
      alert(`"${med.medicineName}" is currently out of stock.`);
      return;
    }

    // Check if already in list
    const exists = selectedItems.find(item => item.medicineId === med.id);
    if (exists) {
      if (exists.quantity >= med.stockQuantity) {
        alert(`Cannot exceed available stock of ${med.stockQuantity} for "${med.medicineName}".`);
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
    const qty = parseInt(qtyString, 10) || 0;
    if (qty > maxStock) {
      alert(`Cannot exceed available stock of ${maxStock}.`);
      return;
    }
    setSelectedItems(prev => prev.map(item => 
      item.medicineId === medId ? { ...item, quantity: qty, amount: qty * parseFloat(item.unitPrice) } : item
    ).filter(item => item.quantity > 0));
  };

  const handleRemoveItem = (medId: number) => {
    setSelectedItems(prev => prev.filter(item => item.medicineId !== medId));
  };

  const compiledSubtotal = selectedItems.reduce((acc, current) => acc + current.amount, 0);
  const compiledTotal = Math.max(0, compiledSubtotal - (parseFloat(discount) || 0));

  const handleFormReset = () => {
    setPatientName('');
    setMobileNumber('');
    if (role !== 'doctor') {
      setDoctorName('');
    }
    setSelectedItems([]);
    setDiscount('0');
    setPaymentMethod('Cash');
    setLatestCreatedBill(null);
  };

  const handleSubmitBill = async () => {
    if (!patientName.trim()) {
      alert("Please specify Patient Name.");
      return;
    }
    if (selectedItems.length === 0) {
      alert("Please add at least one medicine item to bill.");
      return;
    }

    try {
      const response = await fetch('/api/billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientName,
          mobileNumber,
          doctorName: doctorName || 'Dr. Sulaiman',
          totalAmount: compiledTotal.toFixed(2),
          discount: parseFloat(discount) || 0,
          paymentMethod,
          items: selectedItems,
          createdBy: user?.id,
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
      alert(err.message || "Failed to create invoice.");
    }
  };

  const handleTriggerPrint = () => {
    window.print();
  };

  // --- EDITING SYSTEM DRIVERS ---
  const handleSelectToEdit = (bill: any) => {
    setSelectedBillToEdit(bill);
    setEditingItems(bill.items || []);
  };

  const handleSaveEditedBill = async () => {
    if (!selectedBillToEdit) return;
    const sub = editingItems.reduce((sum, i) => sum + (i.quantity * i.unitPrice), 0);
    const disc = parseFloat(selectedBillToEdit.discount) || 0;
    const tot = Math.max(0, sub - disc);

    try {
      const response = await fetch(`/api/billing/${selectedBillToEdit.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientName: selectedBillToEdit.patientName,
          mobileNumber: selectedBillToEdit.mobileNumber,
          doctorName: selectedBillToEdit.doctorName,
          totalAmount: tot.toFixed(2),
          discount: disc,
          paymentMethod: selectedBillToEdit.paymentMethod,
          items: editingItems,
          performerId: user?.id,
          performerRole: role
        })
      });

      if (!response.ok) {
        throw new Error("Unable to save edits.");
      }

      alert("Invoice Modified Successfully! Inventory stocks synchronized.");
      setSelectedBillToEdit(null);
      await fetchData();
    } catch (err: any) {
      alert(err.message || "Failed to update bill.");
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

      alert("Invoice Deleted Successfully. Inventory stock values successfully restored.");
      setConfirmDelete(null);
      await fetchData();
    } catch (err: any) {
      alert(err.message || "Failed to delete bill.");
    }
  };

  // Search filter pipelines
  const filteredMedicines = medicinesList.filter(m => 
    m.medicineName && m.medicineName.toLowerCase().includes((searchMedicine || '').toLowerCase())
  );

  const filteredBillsToEdit = billsList.filter(b => 
    (b.billNumber || '').toLowerCase().includes((searchBillQuery || '').toLowerCase()) ||
    (b.patientName || '').toLowerCase().includes((searchBillQuery || '').toLowerCase())
  );

  const filteredBillsToDelete = billsList.filter(b => 
    (b.billNumber || '').toLowerCase().includes((searchDeleteQuery || '').toLowerCase()) ||
    (b.patientName || '').toLowerCase().includes((searchDeleteQuery || '').toLowerCase())
  );

  return (
    <div className="flex flex-col gap-6 lg:gap-8 h-full">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className={clsx("text-3xl font-display font-bold tracking-tight", isLight ? "text-slate-800" : "text-white")}>Billing Management</h2>
          <p className={clsx("text-sm mt-1", isLight ? "text-slate-500" : "text-slate-400")}>Create, edit, delete and synchronize dynamic invoices</p>
        </div>
        
        <div className="flex items-center gap-4">
          <button 
            onClick={fetchData}
            title="Force synchronization"
            className={clsx("p-2 rounded-xl border transition-colors", 
              isLight ? "border-slate-200 text-slate-600 hover:bg-slate-100" : "border-white/10 text-slate-300 hover:bg-white/5"
            )}
          >
            <RefreshCw className={clsx("w-4 h-4", isLoading && "animate-spin")} />
          </button>

          <div className={clsx("flex p-1 rounded-xl border", isLight ? "bg-slate-100/80 border-slate-200" : "bg-black/20 border-white/5")}>
            <button 
              onClick={() => { setTab('add'); setStatus('editing'); }}
              className={clsx("px-4 py-2 rounded-lg text-sm font-bold transition-all", 
                tab === 'add' ? (isLight ? "bg-white shadow-sm text-cyan-600" : "bg-white/10 text-cyan-400") : (isLight ? "text-slate-500 hover:text-slate-700" : "text-slate-400 hover:text-white")
              )}
            >
              Add Bill
            </button>
            <button 
              onClick={() => setTab('edit')}
              className={clsx("px-4 py-2 rounded-lg text-sm font-bold transition-all", 
                tab === 'edit' ? (isLight ? "bg-white shadow-sm text-cyan-600" : "bg-white/10 text-cyan-400") : (isLight ? "text-slate-500 hover:text-slate-700" : "text-slate-400 hover:text-white")
              )}
            >
              Edit Bill
            </button>
            <button 
              onClick={() => setTab('delete')}
              className={clsx("px-4 py-2 rounded-lg text-sm font-bold transition-all", 
                tab === 'delete' ? (isLight ? "bg-white shadow-sm text-rose-600" : "bg-white/10 text-rose-400") : (isLight ? "text-slate-500 hover:text-slate-700" : "text-slate-400 hover:text-white")
              )}
            >
              Delete Bill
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
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-sm flex items-center gap-2">
          <AlertCircle className="w-5 h-5 animate-bounce" /> {errorMessage}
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
                  <h2 className={clsx("text-3xl font-display font-bold tracking-tight mb-6", isLight ? "text-slate-800" : "text-white")}>Bill Issued Successfully</h2>
                  
                  <div className={clsx("w-full p-6 rounded-2xl border text-left mb-8 shadow-md", isLight ? "bg-white border-slate-200" : "bg-slate-900 border-white/10")}>
                    <div className="flex justify-between items-start border-b pb-4 mb-4 border-slate-200/20">
                      <div>
                        <h3 className={clsx("font-display font-bold text-lg", isLight ? "text-slate-800" : "text-white")}>Sulaiman Clinic</h3>
                        <p className={clsx("text-xs mt-1", isLight ? "text-slate-500" : "text-slate-400")}>Invoice No: {latestCreatedBill.billNumber}</p>
                      </div>
                      <div className={clsx("text-right text-xs", isLight ? "text-slate-500" : "text-slate-400")}>
                        <p>{new Date(latestCreatedBill.createdAt).toLocaleString()}</p>
                        <p className="mt-1">{latestCreatedBill.doctorName}</p>
                      </div>
                    </div>
                    
                    <div className="mb-4">
                      <p className={clsx("text-sm font-semibold mb-1", isLight ? "text-slate-800" : "text-white")}>Patient Name: {latestCreatedBill.patientName}</p>
                      {latestCreatedBill.mobileNumber && <p className={clsx("text-xs", isLight ? "text-slate-500" : "text-slate-400")}>{latestCreatedBill.mobileNumber}</p>}
                    </div>
                    
                    <div className="space-y-2 mb-4 border-b pb-4 border-slate-200/15">
                      {latestCreatedBill.items && latestCreatedBill.items.map((i: any, index: number) => (
                        <div key={index} className="flex justify-between text-sm">
                          <span className={isLight ? "text-slate-600" : "text-slate-400"}>{i.medicineName} × {i.quantity}</span>
                          <span className={clsx("font-medium", isLight ? "text-slate-800" : "text-white")}>₹{i.amount.toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                    
                    <div>
                      <div className="flex justify-between items-center mb-1 text-sm">
                        <span className={isLight ? "text-slate-600" : "text-slate-400"}>Discount</span>
                        <span className={clsx("font-medium", isLight ? "text-slate-800" : "text-white")}>- ₹{parseFloat(latestCreatedBill.discount).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between items-center mt-2">
                        <span className={clsx("font-bold", isLight ? "text-slate-800" : "text-white")}>Total Amount</span>
                        <span className={clsx("text-2xl font-bold text-cyan-500 font-display")}>₹{parseFloat(latestCreatedBill.totalAmount).toFixed(2)}</span>
                      </div>
                      <div className="mt-3 text-right">
                        <span className="text-[10px] font-bold tracking-widest uppercase bg-cyan-500/1s0 text-cyan-500 border border-cyan-500/20 px-2 py-0.5 rounded-md">Paid via {latestCreatedBill.paymentMethod}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-4">
                    <button onClick={handleTriggerPrint} className={clsx("px-8 py-3.5 rounded-xl font-bold flex items-center gap-2 shadow-lg transition-all duration-300 active:scale-95", 
                      isLight ? "bg-cyan-500 text-white shadow-cyan-200/50" : "bg-cyan-500 text-slate-950 shadow-cyan-500/20"
                    )}>
                      <Printer className="w-5 h-5" /> Print Bill
                    </button>
                    <button onClick={() => setStatus('editing')} className={clsx("px-8 py-3.5 rounded-xl font-bold transition-colors", 
                      isLight ? "bg-slate-100 hover:bg-slate-200 text-slate-700" : "bg-white/10 hover:bg-white/20 text-white"
                    )}>
                      Create New Bill
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
                  <div className={clsx("lg:col-span-2 flex flex-col gap-6 p-6 rounded-3xl border backdrop-blur-xl", 
                    isLight ? "bg-white/60 border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
                  )}>
                    {/* Patient Details */}
                    <div>
                      <h3 className={clsx("text-sm font-bold uppercase tracking-widest mb-4", isLight ? "text-slate-800" : "text-white")}>Patient Details</h3>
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
                          <input 
                            type="text" 
                            placeholder="Doctor Name" 
                            value={doctorName}
                            onChange={(e) => setDoctorName(e.target.value)}
                            readOnly={role === 'doctor'}
                            className={clsx(inputClass, role === 'doctor' && 'opacity-70 cursor-not-allowed')} 
                          />
                        </div>
                      </div>
                    </div>
                    
                    <div className="h-px w-full bg-white/5" />

                    {/* Medicine Selection Search */}
                    <div>
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-4">
                        <h3 className={clsx("text-sm font-bold uppercase tracking-widest", isLight ? "text-slate-800" : "text-white")}>All Medicines Inventory Search</h3>
                        <div className="relative max-w-sm w-full">
                          <Search className={clsx("absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4", isLight ? "text-slate-400" : "text-slate-500")} />
                          <input 
                            type="text" 
                            placeholder="Type to filter central inventory..." 
                            value={searchMedicine}
                            onChange={(e) => setSearchMedicine(e.target.value)}
                            className={clsx(inputClass, "pl-10")} 
                          />
                        </div>
                      </div>

                      {searchMedicine && (
                        <div className={clsx("border rounded-2xl overflow-y-auto max-h-48 mb-6", isLight ? "bg-white border-slate-200" : "bg-slate-900 border-white/10")}>
                          <div className="p-2 space-y-1">
                            {filteredMedicines.length === 0 ? (
                              <p className="text-xs p-3 text-slate-500 text-center">No medicines match your query.</p>
                            ) : (
                              filteredMedicines.map(m => (
                                <div 
                                  key={m.id} 
                                  onClick={() => { handleSelectItem(m); setSearchMedicine(''); }}
                                  className={clsx("p-2.5 rounded-lg text-xs flex justify-between items-center cursor-pointer transition-colors", 
                                    isLight ? "hover:bg-slate-100 text-slate-800" : "hover:bg-white/5 text-slate-300"
                                  )}
                                >
                                  <div>
                                    <span className="font-bold">{m.medicineName}</span>
                                  </div>
                                  <div className="flex items-center gap-3">
                                    <span className={clsx("font-bold px-2 py-0.5 rounded", m.stockQuantity < 10 ? "bg-red-500/20 text-red-400" : "bg-emerald-500/20 text-emerald-400")}>
                                      Stock: {m.stockQuantity}
                                    </span>
                                    <span className="text-cyan-400 font-bold">₹{parseFloat(m.mrpPrice).toFixed(2)}</span>
                                    <span className="p-1 rounded-md bg-cyan-500/10 text-cyan-500"><Plus className="w-3 h-3" /></span>
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      )}
                      
                      <div className="overflow-x-auto border rounded-2xl border-white/10">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className={clsx("text-[10px] uppercase tracking-widest border-b bg-black/20", isLight ? "text-slate-500 border-slate-200 bg-slate-50" : "text-slate-400 border-white/10")}>
                              <th className="p-3 font-semibold">Medicine Name</th>
                              <th className="p-3 font-semibold text-center">Unit Cost</th>
                              <th className="p-3 font-semibold text-center w-28">Quantity</th>
                              <th className="p-3 font-semibold text-right">Amount</th>
                              <th className="p-3 font-semibold text-center w-12"></th>
                            </tr>
                          </thead>
                          <tbody className={clsx("text-sm", isLight ? "text-slate-700" : "text-slate-300")}>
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
                                    <td className="p-3 text-center">₹{parseFloat(item.unitPrice).toFixed(2)}</td>
                                    <td className="p-3">
                                      <input 
                                        type="number" 
                                        min="1"
                                        max={matchedInv.stockQuantity}
                                        value={item.quantity} 
                                        onChange={(e) => handleUpdateQuantity(item.medicineId, e.target.value, matchedInv.stockQuantity)}
                                        className={clsx(inputClass, "p-1.5 text-center")} 
                                      />
                                    </td>
                                    <td className="p-3 text-right font-medium">₹{item.amount.toFixed(2)}</td>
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
                    isLight ? "bg-white/60 border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
                  )}>
                    <h3 className={clsx("text-sm font-bold uppercase tracking-widest mb-6", isLight ? "text-slate-800" : "text-white")}>Invoice Summary</h3>
                    
                    <div className="space-y-4 mb-6">
                      <div className={clsx("flex justify-between items-center text-sm", isLight ? "text-slate-600" : "text-slate-400")}>
                        <span>Subtotal</span>
                        <span className={clsx("font-medium", isLight ? "text-slate-800" : "text-white")}>₹{compiledSubtotal.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between items-center text-sm group">
                        <span className={isLight ? "text-slate-600" : "text-slate-400"}>Discount (₹)</span>
                        <input 
                          type="number" 
                          min="0"
                          max={compiledSubtotal}
                          value={discount} 
                          onChange={(e) => setDiscount(e.target.value)}
                          className={clsx(inputClass, "w-24 p-1.5 text-right")} 
                        />
                      </div>
                    </div>
                    
                    <div className={clsx("pt-4 border-t mb-6", isLight ? "border-slate-200" : "border-white/10")}>
                      <div className="flex justify-between items-end">
                        <span className={clsx("text-lg font-bold font-display", isLight ? "text-slate-800" : "text-white")}>Total Amount</span>
                        <span className={clsx("text-3xl font-bold font-display tracking-tight text-transparent bg-clip-text bg-gradient-to-r", 
                          isLight ? "from-cyan-600 to-blue-600" : "from-cyan-400 to-blue-400"
                        )}>₹{compiledTotal.toFixed(2)}</span>
                      </div>
                    </div>

                    <div className="space-y-3 mb-8">
                      <label className={labelClass}>Payment Method</label>
                      <div className="grid grid-cols-2 gap-3">
                        <button 
                          onClick={() => setPaymentMethod('Cash')}
                          className={clsx("py-2.5 rounded-xl text-sm font-bold border transition-all duration-200", 
                            paymentMethod === 'Cash' 
                              ? (isLight ? "border-cyan-500 bg-cyan-50 text-cyan-700 shadow-sm" : "border-cyan-500/50 bg-cyan-500/10 text-cyan-400") 
                              : (isLight ? "border-slate-200 bg-white text-slate-500 hover:bg-slate-50" : "border-white/10 bg-black/20 text-slate-400 hover:bg-white/5")
                          )}
                        >
                          Cash
                        </button>
                        <button 
                          onClick={() => setPaymentMethod('UPI')}
                          className={clsx("py-2.5 rounded-xl text-sm font-bold border transition-all duration-200", 
                            paymentMethod === 'UPI' 
                              ? (isLight ? "border-cyan-500 bg-cyan-50 text-cyan-700 shadow-sm" : "border-cyan-500/50 bg-cyan-500/10 text-cyan-400") 
                              : (isLight ? "border-slate-200 bg-white text-slate-500 hover:bg-slate-50" : "border-white/10 bg-black/20 text-slate-400 hover:bg-white/5")
                          )}
                        >
                          UPI
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-col gap-3">
                      <button 
                        onClick={handleSubmitBill}
                        className={clsx("w-full py-4 rounded-xl font-bold shadow-lg transition-transform hover:scale-105 active:scale-95 flex justify-center items-center gap-2", 
                          isLight ? "bg-cyan-500 hover:bg-cyan-400 text-white shadow-cyan-200/50" : "bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-cyan-500/20"
                        )}
                      >
                        Submit & Sync
                      </button>
                      <button 
                        onClick={handleFormReset}
                        className={clsx("w-full py-4 rounded-xl font-bold transition-colors", 
                          isLight ? "bg-slate-100 hover:bg-slate-200 text-slate-700" : "bg-white/5 hover:bg-white/10 text-white"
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
                  isLight ? "bg-white/60 border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
                )}>
                  <div className="flex justify-between items-center border-b pb-4 mb-6 border-white/10">
                    <div>
                      <h3 className={clsx("text-lg font-bold font-display", isLight ? "text-slate-800" : "text-white")}>Editing Bill details: {selectedBillToEdit.billNumber}</h3>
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
                      <input 
                        type="text" 
                        value={selectedBillToEdit.doctorName} 
                        onChange={(e) => setSelectedBillToEdit({ ...selectedBillToEdit, doctorName: e.target.value })}
                        className={inputClass} 
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Discount Deducted (₹)</label>
                      <input 
                        type="number" 
                        value={selectedBillToEdit.discount} 
                        onChange={(e) => setSelectedBillToEdit({ ...selectedBillToEdit, discount: e.target.value })}
                        className={inputClass} 
                      />
                    </div>
                  </div>

                  {/* Edit Items row list */}
                  <div className="mb-6">
                    <h4 className="text-xs font-bold uppercase tracking-widest text-cyan-400 mb-3">Invoice Medicine Items</h4>
                    <div className="border rounded-2xl border-white/5 overflow-hidden">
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
                                    const val = parseInt(e.target.value, 10) || 1;
                                    setEditingItems(prev => prev.map((inner, i) => 
                                      i === index ? { ...inner, quantity: val, amount: val * inner.unitPrice } : inner
                                    ));
                                  }}
                                  className={clsx(inputClass, "p-1.5 text-center")} 
                                />
                              </td>
                              <td className="p-3 text-right">₹{parseFloat(item.unitPrice).toFixed(2)}</td>
                              <td className="p-3 text-right font-bold">₹{(item.quantity * item.unitPrice).toFixed(2)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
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
                      className="px-6 py-2.5 bg-cyan-700 hover:bg-cyan-600 rounded-xl font-bold text-sm text-white"
                    >
                      Save & Sync
                    </button>
                  </div>
                </div>
              ) : (
                // Invoice search to edit
                <div className={clsx("p-6 rounded-3xl border backdrop-blur-xl", 
                  isLight ? "bg-white/60 border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
                )}>
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                    <h3 className={clsx("text-lg font-bold font-display", isLight ? "text-slate-800" : "text-white")}>Select Bill to Edit</h3>
                    <div className="relative w-full sm:w-64">
                      <Search className={clsx("absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4", isLight ? "text-slate-400" : "text-slate-500")} />
                      <input 
                        type="text" 
                        placeholder="Search invoice or patient..." 
                        value={searchBillQuery}
                        onChange={(e) => setSearchBillQuery(e.target.value)}
                        className={clsx(inputClass, "pl-10 py-2")} 
                      />
                    </div>
                  </div>
                  <div className="overflow-x-auto border rounded-2xl border-white/10">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className={clsx("text-[10px] uppercase tracking-widest border-b bg-black/10", isLight ? "text-slate-500 border-slate-200 bg-slate-50" : "text-slate-400 border-white/10")}>
                          <th className="p-4 font-semibold">Bill Number</th>
                          <th className="p-4 font-semibold">Patient Name</th>
                          <th className="p-4 font-semibold">Doctor Name</th>
                          <th className="p-4 font-semibold">Date</th>
                          <th className="p-4 font-semibold text-right">Total Amount</th>
                          <th className="p-4 font-semibold text-center w-24">Action</th>
                        </tr>
                      </thead>
                      <tbody className={clsx("text-sm", isLight ? "text-slate-700" : "text-slate-300")}>
                        {filteredBillsToEdit.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="p-8 text-center text-xs text-slate-500">No matching bills found in database.</td>
                          </tr>
                        ) : (
                          filteredBillsToEdit.map((bill) => (
                            <tr key={bill.id} className={clsx("border-b last:border-0", isLight ? "border-slate-100" : "border-white/5")}>
                              <td className="p-4 font-bold text-cyan-400">{bill.billNumber}</td>
                              <td className="p-4 font-semibold">{bill.patientName}</td>
                              <td className="p-4 text-xs">{bill.doctorName}</td>
                              <td className="p-4 text-xs">{new Date(bill.createdAt).toLocaleDateString()}</td>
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
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'delete' && (
            <div className={clsx("p-6 rounded-3xl border backdrop-blur-xl", 
              isLight ? "bg-white/60 border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
            )}>
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                <h3 className={clsx("text-lg font-bold font-display", isLight ? "text-slate-800" : "text-white")}>Delete Invoice</h3>
                <div className="relative w-full sm:w-64">
                  <Search className={clsx("absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4", isLight ? "text-slate-400" : "text-slate-500")} />
                  <input 
                    type="text" 
                    placeholder="Search invoice number..." 
                    value={searchDeleteQuery}
                    onChange={(e) => setSearchDeleteQuery(e.target.value)}
                    className={clsx(inputClass, "pl-10 py-2")} 
                  />
                </div>
              </div>
              <div className="overflow-x-auto border rounded-2xl border-white/10">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className={clsx("text-[10px] uppercase tracking-widest border-b bg-black/10", isLight ? "text-slate-500 border-slate-200 bg-slate-50" : "text-slate-400 border-white/10")}>
                      <th className="p-4 font-semibold">Bill Number</th>
                      <th className="p-4 font-semibold">Patient Name</th>
                      <th className="p-4 font-semibold">Date</th>
                      <th className="p-4 font-semibold text-right">Total Amount</th>
                      <th className="p-4 font-semibold text-center w-32">Action</th>
                    </tr>
                  </thead>
                  <tbody className={clsx("text-sm", isLight ? "text-slate-700" : "text-slate-300")}>
                    {filteredBillsToDelete.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-xs text-slate-500">No dynamic invoices ready for deletion.</td>
                      </tr>
                    ) : (
                      filteredBillsToDelete.map((bill) => (
                        <tr key={bill.id} className={clsx("border-b last:border-0", isLight ? "border-slate-100" : "border-white/5")}>
                          <td className="p-4 font-bold text-cyan-400">{bill.billNumber}</td>
                          <td className="p-4 font-semibold">{bill.patientName}</td>
                          <td className="p-4 text-xs">{new Date(bill.createdAt).toLocaleDateString()}</td>
                          <td className="p-4 text-right font-medium">₹{parseFloat(bill.totalAmount).toFixed(2)}</td>
                          <td className="p-4 text-center">
                            {confirmDelete === bill.id ? (
                              <div className="flex items-center justify-center gap-2">
                                <button onClick={() => setConfirmDelete(null)} className="text-xs font-bold text-slate-500 hover:text-slate-700">Cancel</button>
                                <button 
                                  onClick={() => handleDeleteBill(bill.id)}
                                  className="text-[10px] font-bold text-rose-500 hover:text-rose-600 bg-rose-500/10 px-2 py-1 rounded-md"
                                >
                                  Confirm Delete
                                </button>
                              </div>
                            ) : (
                              <button 
                                onClick={() => setConfirmDelete(bill.id)} 
                                className={clsx("px-3 py-1.5 rounded-lg flex items-center justify-center gap-1.5 mx-auto font-medium text-xs transition-colors", 
                                  isLight ? "text-rose-600 bg-rose-50 hover:bg-rose-100" : "text-rose-400 bg-rose-500/10 hover:bg-rose-500/20"
                                )}
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Delete
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
