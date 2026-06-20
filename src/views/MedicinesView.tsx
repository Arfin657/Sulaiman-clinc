import React, { useState, useEffect } from 'react';
import { Plus, Search, Trash2, Edit, Save, X, AlertCircle, RefreshCw } from 'lucide-react';
import { clsx } from 'clsx';
import type { Theme } from '../types';

interface MedicinesViewProps {
  theme: Theme;
  user?: any;
}

export function MedicinesView({ theme, user }: MedicinesViewProps) {
  const isLight = theme === 'light';
  
  const [activeTab, setActiveTab] = useState<'list' | 'add'>('list');
  const [medicinesList, setMedicinesList] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  
  // Search state
  const [searchQuery, setSearchQuery] = useState('');

  // Inline edit state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');
  const [editExpiry, setEditExpiry] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editStock, setEditStock] = useState('');

  // Add form fields
  const [addName, setAddName] = useState('');
  const [addExpiry, setAddExpiry] = useState('');
  const [addPrice, setAddPrice] = useState('');
  const [addStock, setAddStock] = useState('');
  const [addSuccessMessage, setAddSuccessMessage] = useState<string | null>(null);

  const inputClass = clsx(
    "w-full rounded-xl px-4 py-3 text-sm focus:outline-none transition-colors border",
    isLight ? "bg-white/80 border-slate-200 text-slate-800 placeholder:text-slate-400 focus:border-cyan-500/50" 
            : "bg-slate-900/50 border-white/10 text-white placeholder:text-slate-600 focus:border-cyan-500/50"
  );
  
  const labelClass = clsx("block text-[10px] font-bold uppercase tracking-wider mb-2 ml-1", 
    isLight ? "text-slate-600" : "text-slate-400"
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
  }, []);

  // Submit new medicine entry
  const handleAddMedicine = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setAddSuccessMessage(null);

    if (!addName.trim() || !addExpiry || !addPrice || !addStock) {
      setErrorMessage("Please fill down all mandatory fields.");
      return;
    }

    try {
      const response = await fetch('/api/medicines', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: addName,
          expiry: addExpiry,
          price: parseFloat(addPrice),
          stock: parseInt(addStock, 10),
          createdBy: user?.id
        })
      });

      if (!response.ok) {
        throw new Error("Unable to create medicine entry.");
      }

      setAddSuccessMessage(`"${addName}" registered and synchronized across all portals successfully.`);
      setAddName('');
      setAddExpiry('');
      setAddPrice('');
      setAddStock('');

      await fetchMedicines();
      setTimeout(() => setAddSuccessMessage(null), 4000);
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to persist medicine.");
    }
  };

  // Turn on inline edits
  const handleStartEditing = (med: any) => {
    setEditingId(med.id);
    setEditName(med.medicineName);
    // Format date string to YYYY-MM-DD
    const isoDate = med.expiryDate ? new Date(med.expiryDate).toISOString().substring(0, 10) : '';
    setEditExpiry(isoDate);
    setEditPrice(parseFloat(med.mrpPrice).toString());
    setEditStock(med.stockQuantity.toString());
  };

  // Save inline modifications
  const handleSaveEdit = async (mId: number) => {
    setErrorMessage(null);
    try {
      const response = await fetch(`/api/medicines/${mId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editName,
          expiry: editExpiry,
          price: parseFloat(editPrice),
          stock: parseInt(editStock, 10)
        })
      });

      if (!response.ok) {
        throw new Error("Modification save request failed on server.");
      }

      setEditingId(null);
      await fetchMedicines();
    } catch (err: any) {
      setErrorMessage(err.message || "Could not edit medicine record.");
    }
  };

  // Delete medicine transaction
  const handleDeleteMedicine = async (mId: number, name: string) => {
    const confirm = window.confirm(`Are you certain you wish to purge "${name}" from pharmacy listings and central billing logs?`);
    if (!confirm) return;

    setErrorMessage(null);
    try {
      const response = await fetch(`/api/medicines/${mId}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error("Could not process deletion query.");
      }

      await fetchMedicines();
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to delete medicine entry.");
    }
  };

  // Filter list with query
  const filteredMedicinesList = medicinesList.filter(m => 
    (m.medicineName || '').toLowerCase().includes((searchQuery || '').toLowerCase())
  );

  return (
    <div className="flex flex-col gap-6 lg:gap-8 h-full">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className={clsx("text-3xl font-display font-bold tracking-tight", isLight ? "text-slate-800" : "text-white")}>Medicine Inventory</h2>
          <p className={clsx("text-sm mt-1", isLight ? "text-slate-500" : "text-slate-400")}>Manage clinic pharmacy stock and prices in real-time</p>
        </div>
        
        <div className="flex items-center gap-4">
          <button 
            onClick={fetchMedicines}
            className={clsx("p-2 rounded-xl border transition-colors", 
              isLight ? "border-slate-200 text-slate-600 hover:bg-slate-100" : "border-white/10 text-slate-300 hover:bg-white/5"
            )}
          >
            <RefreshCw className={clsx("w-4 h-4", isLoading && "animate-spin")} />
          </button>

          <div className={clsx("flex p-1 rounded-xl border", isLight ? "bg-slate-100/80 border-slate-200" : "bg-black/20 border-white/5")}>
            <button 
              onClick={() => { setActiveTab('list'); setAddSuccessMessage(null); }}
              className={clsx("px-4 py-2 rounded-lg text-sm font-medium transition-all", 
                activeTab === 'list' 
                  ? (isLight ? "bg-white shadow text-slate-800" : "bg-slate-800 text-white") 
                  : (isLight ? "text-slate-500 hover:text-slate-800" : "text-slate-400 hover:text-white")
              )}
            >
              All Medicines
            </button>
            <button 
              onClick={() => setActiveTab('add')}
              className={clsx("px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2", 
                activeTab === 'add' 
                  ? (isLight ? "bg-white shadow text-slate-800" : "bg-slate-800 text-white") 
                  : (isLight ? "text-slate-500 hover:text-slate-800" : "text-slate-400 hover:text-white")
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
        <div className={clsx("p-6 max-w-2xl rounded-3xl border backdrop-blur-xl", 
          isLight ? "bg-white/60 border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
        )}>
          <h3 className={clsx("text-xl font-bold font-display mb-6", isLight ? "text-slate-800" : "text-white")}>Add New Medicine</h3>
          
          <form onSubmit={handleAddMedicine} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className={labelClass}>Medicine Name</label>
                <input 
                  type="text" 
                  value={addName}
                  onChange={(e) => setAddName(e.target.value)}
                  placeholder="e.g. Paracetamol 500mg" 
                  className={inputClass} 
                />
              </div>
              <div>
                <label className={labelClass}>Expiry Date</label>
                <input 
                  type="date" 
                  value={addExpiry}
                  onChange={(e) => setAddExpiry(e.target.value)}
                  className={inputClass} 
                />
              </div>
              <div>
                <label className={labelClass}>MRP Price (₹)</label>
                <input 
                  type="number" 
                  value={addPrice}
                  onChange={(e) => setAddPrice(e.target.value)}
                  placeholder="0.00" 
                  step="0.01" 
                  className={inputClass} 
                />
              </div>
              <div>
                <label className={labelClass}>Stock Quantity (Units)</label>
                <input 
                  type="number" 
                  value={addStock}
                  onChange={(e) => setAddStock(e.target.value)}
                  placeholder="Enter stock count" 
                  className={inputClass} 
                />
              </div>
            </div>
            
            <div className="pt-4 flex gap-4 border-t border-white/5">
              <button type="submit" className={clsx("px-6 py-3 rounded-xl font-bold transition-all duration-300 shadow-lg active:scale-95", 
                isLight ? "bg-cyan-500 hover:bg-cyan-400 text-white shadow-cyan-200/50" : "bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-cyan-500/20"
              )}>
                Save Medicine & Sync
              </button>
              <button 
                type="button" 
                onClick={() => {
                  setAddName('');
                  setAddExpiry('');
                  setAddPrice('');
                  setAddStock('');
                }}
                className={clsx("px-6 py-3 rounded-xl font-bold transition-colors", 
                  isLight ? "bg-slate-100 hover:bg-slate-200 text-slate-700" : "bg-white/10 hover:bg-white/20 text-white"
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
          isLight ? "bg-white/60 border-white/80 shadow-slate-200/50" : "bg-white/5 border-white/10"
        )}>
          <div className="flex justify-between items-center mb-6">
            <div className={clsx("flex items-center gap-2 px-4 py-2.5 rounded-full border w-full max-w-sm",
              isLight ? "bg-white border-slate-200" : "bg-slate-900/50 border-white/10"
            )}>
              <Search className={clsx("w-4 h-4", isLight ? "text-slate-400" : "text-slate-500")} />
              <input 
                type="text" 
                placeholder="Search medicines by name..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={clsx("bg-transparent text-sm w-full focus:outline-none", 
                  isLight ? "text-slate-800 placeholder:text-slate-400" : "text-white placeholder:text-slate-500"
                )} 
              />
            </div>
          </div>
          
          <div className="overflow-x-auto border border-white/5 rounded-2xl">
            <table className="w-full text-left border-collapse min-w-[800px]">
              <thead>
                <tr className={clsx("text-xs uppercase tracking-wider border-b bg-black/10", isLight ? "text-slate-500 border-slate-200 bg-slate-50" : "text-slate-400 border-white/10")}>
                  <th className="py-3 px-4 font-semibold">Medicine Name</th>
                  <th className="py-3 px-4 font-semibold">Expiry Date</th>
                  <th className="py-3 px-4 font-semibold">MRP Price (₹)</th>
                  <th className="py-3 px-4 font-semibold">Stock</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className={clsx("text-sm divide-y", isLight ? "text-slate-700 divide-slate-100" : "text-slate-300 divide-white/5")}>
                {isLoading ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-500">Syncing index...</td>
                  </tr>
                ) : filteredMedicinesList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-500">No pharmacy entries found matching your query.</td>
                  </tr>
                ) : (
                  filteredMedicinesList.map((med) => (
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
                            <input 
                              type="date" 
                              value={editExpiry} 
                              onChange={(e) => setEditExpiry(e.target.value)}
                              className={inputClass} 
                              style={{padding: '8px 12px'}}
                            />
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
                            <input 
                              type="number" 
                              value={editStock} 
                              onChange={(e) => setEditStock(e.target.value)}
                              className={inputClass} 
                              style={{padding: '8px 12px'}}
                            />
                          </td>
                          <td className="py-3 px-4 text-right flex justify-end gap-2">
                            <button 
                              onClick={() => handleSaveEdit(med.id)} 
                              title="Commit update"
                              className={clsx("p-2 rounded-lg", isLight ? "bg-emerald-100 text-emerald-600 hover:bg-emerald-200" : "bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30")}
                            >
                              <Save className="w-4 h-4" />
                            </button>
                            <button 
                              onClick={() => setEditingId(null)} 
                              title="Cancel"
                              className={clsx("p-2 rounded-lg", isLight ? "bg-slate-100 text-slate-600 hover:bg-slate-200" : "bg-white/10 text-slate-300 hover:bg-white/20")}
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="py-4 px-4 font-bold">{med.medicineName}</td>
                          <td className="py-4 px-4 text-xs text-slate-500">{med.expiryDate ? new Date(med.expiryDate).toLocaleDateString() : 'N/A'}</td>
                          <td className="py-4 px-4 font-semibold text-cyan-400">₹{parseFloat(med.mrpPrice).toFixed(2)}</td>
                          <td className="py-4 px-4">
                            <span className={clsx("px-2.5 py-1 rounded-md text-xs font-bold", 
                              med.stockQuantity <= 0 ? "bg-red-500/20 text-red-400" : 
                              med.stockQuantity < 10 ? "bg-orange-500/20 text-orange-400" : 
                              (isLight ? "bg-emerald-100 text-emerald-700" : "bg-emerald-500/20 text-emerald-400")
                            )}>
                              {med.stockQuantity}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-right">
                            <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button 
                                onClick={() => handleStartEditing(med)}
                                className={clsx("p-2 rounded-lg transition-colors", isLight ? "text-cyan-600 hover:bg-cyan-50" : "text-cyan-400 hover:bg-white/10")}
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                              <button 
                                onClick={() => handleDeleteMedicine(med.id, med.medicineName)}
                                className={clsx("p-2 rounded-lg transition-colors", isLight ? "text-rose-600 hover:bg-rose-50" : "text-rose-400 hover:bg-rose-500/10")}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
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
