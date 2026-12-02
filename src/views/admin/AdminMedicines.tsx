import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Plus, Trash2, Edit2, RefreshCw, ShoppingCart, ArrowRightLeft, History, FileText, Download } from 'lucide-react';
import { clsx } from 'clsx';
import { format } from 'date-fns';
import { drawPdfHeader } from '../../utils/pdfGenerator';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { useTheme } from '../../context/ThemeContext';

const medicineTypes = ['Tablet', 'Syrup', 'Injection', 'Capsule', 'Drops', 'Cream', 'Ointment', 'Powder', 'Others', 'Fees'];

export function AdminMedicines({ themeName, user = { id: 1, role: 'admin', fullName: 'Super Admin' } }: { themeName: string, user?: any }) {
  const { logoUrl } = useTheme();
  const [medicines, setMedicines] = useState<any[]>([]);
  const [purchases, setPurchases] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'all' | 'add' | 'purchase' | 'history' | 'transfer' | 'reports'>('all');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  
  // Basic med form
  const [name, setName] = useState('');
  const [type, setType] = useState('Tablet');
  const [customType, setCustomType] = useState('');
  const [expiry, setExpiry] = useState('');
  const [price, setPrice] = useState('');
  const [pharmacyStock, setPharmacyStock] = useState('0');
  const [godownStock, setGodownStock] = useState('0');

  // Filter
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  // Purchase Entry form
  const [supplierName, setSupplierName] = useState('');
  const [receivedDate, setReceivedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [receivedTime, setReceivedTime] = useState(new Date().toLocaleTimeString('en-US', { hour12: false }).substring(0,5));
  const [deliveredBy, setDeliveredBy] = useState('');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [remarks, setRemarks] = useState('');
  const [purchaseItems, setPurchaseItems] = useState<any[]>([{ medicineId: '', medicineName: '', medicineType: 'Tablet', quantity: 1, unitPrice: 0, totalPrice: 0 }]);

  // Transfer form
  const [transferMedId, setTransferMedId] = useState('');
  const [transferQty, setTransferQty] = useState('');

  // Report filters
  const [reportType, setReportType] = useState<'Daily' | 'Weekly' | 'Monthly' | 'Yearly'>('Daily');

  const fetchMeds = async () => {
    try {
      const res = await fetch('/api/medicines');
      if (res.ok) setMedicines(await res.json());
    } catch (e) {}
  };

  const fetchPurchases = async () => {
    try {
      const res = await fetch('/api/purchases');
      if (res.ok) setPurchases(await res.json());
    } catch (e) {}
  };

  useEffect(() => {
    fetchMeds();
    fetchPurchases();
  }, []);

  const handleResetMed = () => {
    setName(''); setType('Tablet'); setCustomType(''); setExpiry(''); setPrice(''); setPharmacyStock('0'); setGodownStock('0'); setEditingId(null);
  };

  const handleSaveMed = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      const finalType = type === 'Others' ? customType : type;
      const payload = { 
        name, 
        type: finalType, 
        expiry: type === 'Fees' ? '2099-12-31' : expiry, 
        price, 
        stock: type === 'Fees' ? '0' : pharmacyStock, 
        godownStock: type === 'Fees' ? '0' : godownStock,
        user
      };
      const url = editingId ? `/api/medicines/${editingId}` : '/api/medicines';
      const res = await fetch(url, {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        setSuccessMsg(editingId ? 'Medicine updated successfully.' : 'Medicine added successfully.');
        setTimeout(() => setSuccessMsg(''), 4000);
        handleResetMed();
        fetchMeds();
        // setActiveTab('all');
      } else {
        setErrorMsg('Something went wrong. Please try again.');
        setTimeout(() => setErrorMsg(''), 4000);
      }
    } catch (e) {
      setErrorMsg('Something went wrong. Please try again.');
      setTimeout(() => setErrorMsg(''), 4000);
    }
  };

  const handleEditMed = (m: any) => {
    setEditingId(m.id);
    setName(m.medicineName);
    if (medicineTypes.includes(m.medicineType)) {
      setType(m.medicineType || 'Tablet');
      setCustomType('');
    } else {
      setType('Others');
      setCustomType(m.medicineType || '');
    }
    setExpiry(m.expiryDate ? format(new Date(m.expiryDate), 'yyyy-MM-dd') : '');
    setPrice(m.mrpPrice);
    setPharmacyStock(m.stockQuantity.toString());
    setGodownStock(m.godownStock.toString());
    setActiveTab('add');
  };

  const handleDeleteMed = async (id: number) => {
    if (!confirm("Delete medicine?")) return;
    try {
      const queryParams = new URLSearchParams({
        userId: String(user?.id || ''),
        userName: user?.fullName || 'Unknown',
        userRole: user?.role || 'Unknown'
      });
      await fetch(`/api/medicines/${id}?${queryParams.toString()}`, { method: 'DELETE' });
      fetchMeds();
    } catch (e) {}
  };

  const handleSavePurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const totalAmount = purchaseItems.reduce((sum, item) => sum + parseFloat(item.totalPrice || 0), 0);
    try {
      const res = await fetch('/api/purchases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          supplierName, receivedDate, receivedTime, deliveredBy, vehicleNumber, invoiceNumber, totalAmount, remarks, items: purchaseItems
        })
      });
      if (res.ok) {
        setSuccessMsg('Purchase Entry Saved!');
        setTimeout(() => setSuccessMsg(''), 3000);
        fetchMeds();
        fetchPurchases();
        // setActiveTab('history');
        // reset
        setSupplierName(''); setVehicleNumber(''); setInvoiceNumber(''); setRemarks(''); setDeliveredBy('');
        setPurchaseItems([{ medicineId: '', medicineName: '', medicineType: 'Tablet', quantity: 1, unitPrice: 0, totalPrice: 0 }]);
      } else {
        setErrorMsg('Something went wrong. Please try again.');
        setTimeout(() => setErrorMsg(''), 4000);
      }
    } catch (e) {
      setErrorMsg('Something went wrong. Please try again.');
      setTimeout(() => setErrorMsg(''), 4000);
    }
  };

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!transferMedId || !transferQty) return;
    try {
      const res = await fetch('/api/stock-transfer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ medicineId: transferMedId, transferQuantity: transferQty })
      });
      if (res.ok) {
        setSuccessMsg('Stock Transferred to Pharmacy!');
        setTimeout(() => setSuccessMsg(''), 3000);
        setTransferMedId('');
        setTransferQty('');
        fetchMeds();
      } else {
        setErrorMsg('Something went wrong. Please try again.');
        setTimeout(() => setErrorMsg(''), 4000);
      }
    } catch(e) {
      setErrorMsg('Something went wrong. Please try again.');
      setTimeout(() => setErrorMsg(''), 4000);
    }
  };

  const filteredPurchases = useMemo(() => {
    const now = new Date();
    return purchases.filter(p => {
      const d = new Date(p.receivedDate);
      if (reportType === 'Daily') return d.toDateString() === now.toDateString();
      if (reportType === 'Weekly') {
        const w = new Date(now); w.setDate(w.getDate() - 7);
        return d >= w;
      }
      if (reportType === 'Monthly') return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      if (reportType === 'Yearly') return d.getFullYear() === now.getFullYear();
      return true;
    });
  }, [purchases, reportType]);

  const filteredMedicinesList = useMemo(() => {
    return medicines.filter(m => {
      if (selectedCategory === 'All') return true;
      if (selectedCategory === 'Others') return !medicineTypes.filter(t => t !== 'Others').includes(m.medicineType);
      return m.medicineType === selectedCategory;
    });
  }, [medicines, selectedCategory]);

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCategory]);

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

  const generateReportPDF = async () => {
    try {
      const doc = new jsPDF({ compress: true });
      let currentY = await drawPdfHeader(doc, logoUrl);

      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(15, 23, 42);
      doc.text(`${reportType} Stock Purchase Report`, 105, currentY, { align: 'center' });
      currentY += 8;

      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text(`Generated: ${new Date().toLocaleString()}`, 105, currentY, { align: 'center' });
      currentY += 10;

      // Filter purchases based on reportType
      const tableData: any[] = [];
      filteredPurchases.forEach(p => {
        tableData.push([
          p.supplierName,
          p.invoiceNumber,
          new Date(p.receivedDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
          p.receivedTime,
          p.items?.length || 0,
          `Rs. ${parseFloat(p.totalAmount || '0').toFixed(2)}`
        ]);
      });

      autoTable(doc, {
        startY: currentY,
        head: [['Supplier Name', 'Invoice Number', 'Purchase Date', 'Purchase Time', 'Medicine Count', 'Total Amount']],
        body: tableData,
        theme: 'grid',
        headStyles: { fillColor: [6, 182, 212] }
      });

      doc.save(`Stock_Purchase_Report_${reportType}.pdf`);
    } catch(e) {}
  };

  const handleDownloadMedicinesPDF = async () => {
    try {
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
    } catch(e) {}
  };

  const cardStyle = themeName === 'white' ? 'bg-white border-slate-200 text-slate-800' : 'bg-slate-900 border-slate-800 text-white';
  const labelStyle = themeName === 'white' ? 'text-slate-600' : 'text-slate-400';
  const inputStyle = themeName === 'white'
    ? 'w-full bg-white border border-slate-300 text-slate-900 rounded-lg px-3 py-2'
    : 'w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2';

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h2 className={`text-2xl font-bold ${themeName === 'white' ? 'text-slate-800' : 'text-slate-200'}`}>Inventory & Purchases</h2>
        
        {/* Mobile Tab Dropdown */}
        <div className="block md:hidden">
          <select 
            value={activeTab} 
            onChange={(e) => setActiveTab(e.target.value as any)}
            className={`w-full px-4 py-3 rounded-xl text-sm font-bold border outline-none appearance-none cursor-pointer ${
              themeName === 'light' || themeName === 'white'
                ? "bg-white border-slate-300 text-slate-800" 
                : "bg-slate-900 border-slate-700 text-white"
            }`}
          >
            <option value="all">Medicines List</option>
            <option value="add">Add Medicine</option>
            <option value="purchase">Purchase Entry</option>
            <option value="history">History</option>
            <option value="reports">Reports</option>
          </select>
        </div>

        {/* Desktop Tabs */}
        <div className="hidden md:flex flex-wrap gap-2">
          <button onClick={() => setActiveTab('all')} className={clsx("px-3 py-2 rounded-lg text-sm font-semibold border", activeTab === 'all' ? "bg-cyan-600 text-white border-cyan-600" : `border-transparent ${labelStyle} hover:bg-slate-800/10`)}>
            Medicines
          </button>
          <button onClick={() => { setActiveTab('add'); handleResetMed(); }} className={clsx("px-3 py-2 rounded-lg text-sm font-semibold border", activeTab === 'add' ? "bg-cyan-600 text-white border-cyan-600" : `border-transparent ${labelStyle} hover:bg-slate-800/10`)}>
            Add Med
          </button>
          <button onClick={() => setActiveTab('purchase')} className={clsx("px-3 py-2 rounded-lg text-sm font-semibold border", activeTab === 'purchase' ? "bg-cyan-600 text-white border-cyan-600" : `border-transparent ${labelStyle} hover:bg-slate-800/10`)}>
            Purchase Entry
          </button>
          <button onClick={() => setActiveTab('history')} className={clsx("px-3 py-2 rounded-lg text-sm font-semibold border", activeTab === 'history' ? "bg-cyan-600 text-white border-cyan-600" : `border-transparent ${labelStyle} hover:bg-slate-800/10`)}>
            History
          </button>
          <button onClick={() => setActiveTab('reports')} className={clsx("px-3 py-2 rounded-lg text-sm font-semibold border", activeTab === 'reports' ? "bg-cyan-600 text-white border-cyan-600" : `border-transparent ${labelStyle} hover:bg-slate-800/10`)}>
            Reports
          </button>
        </div>
      </div>

      {successMsg && (
        <div className="bg-emerald-500/10 text-emerald-500 px-6 py-3 rounded-lg font-bold">
          {successMsg}
        </div>
      )}

      {errorMsg && (
        <div className="bg-red-500/10 text-red-500 px-6 py-3 rounded-lg font-bold">
          {errorMsg}
        </div>
      )}

      {/* 1. All Medicines */}
      {activeTab === 'all' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
            <div className="w-full sm:w-auto min-w-[200px]">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className={`w-full px-4 py-2.5 rounded-xl text-sm font-bold border outline-none appearance-none cursor-pointer ${
                  themeName === 'light' 
                    ? "bg-white border-slate-300 text-slate-800 focus:border-cyan-500" 
                    : "bg-slate-900 border-slate-700 text-white focus:border-cyan-500"
                }`}
              >
                <option value="All">All Types</option>
                {medicineTypes.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            
            <button
              onClick={handleDownloadMedicinesPDF}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-cyan-600 text-white text-sm font-bold rounded-xl hover:bg-cyan-700 transition-colors w-full sm:w-auto shrink-0"
            >
              <Download className="w-4 h-4" />
              Download PDF
            </button>
          </div>
          <div className={`hidden md:block border rounded-xl overflow-x-auto ${cardStyle}`}>
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-800/10">
                <tr>
                  <th className="p-4 font-semibold">Medicine</th>
                  <th className="p-4 font-semibold">Type</th>
                  <th className="p-4 font-semibold">MRP</th>
                  <th className="p-4 font-semibold">Godown Stock</th>
                  <th className="p-4 font-semibold">Pharmacy Stock</th>
                  <th className="p-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/20">
                {paginatedMedicines.map(m => (
                  <tr key={m.id} className="hover:bg-slate-800/5">
                    <td className="p-4 font-bold">{m.medicineName}</td>
                    <td className="p-4">{m.medicineType || 'N/A'}</td>
                    <td className="p-4">₹{m.mrpPrice}</td>
                    <td className="p-4 font-bold text-orange-500">{m.medicineType === 'Fees' ? '-' : m.godownStock}</td>
                    <td className="p-4 font-bold text-emerald-500">{m.medicineType === 'Fees' ? '-' : m.stockQuantity}</td>
                    <td className="p-4 text-right">
                      <button onClick={() => handleEditMed(m)} className="p-2 text-cyan-600"><Edit2 className="w-4 h-4" /></button>
                      <button onClick={() => handleDeleteMed(m.id)} className="p-2 text-red-500"><Trash2 className="w-4 h-4" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card Layout */}
          <div className="block md:hidden space-y-4">
            {paginatedMedicines.map(m => (
              <div key={m.id} className={`p-4 rounded-xl border flex flex-col gap-3 ${cardStyle}`}>
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-bold text-lg">{m.medicineName}</h4>
                    <span className="text-sm text-slate-500">{m.medicineType || 'N/A'}</span>
                  </div>
                  <div className="font-bold text-cyan-600">
                    ₹{m.mrpPrice}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <div className="flex flex-col">
                    <span className="text-xs text-slate-500">Godown Stock</span>
                    <span className="font-bold text-orange-500">{m.medicineType === 'Fees' ? '-' : m.godownStock}</span>
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="text-xs text-slate-500">Pharmacy Stock</span>
                    <span className="font-bold text-emerald-500">{m.medicineType === 'Fees' ? '-' : m.stockQuantity}</span>
                  </div>
                </div>
                <div className="flex justify-end gap-2 mt-2 pt-3 border-t border-slate-700/20">
                  <button 
                    onClick={() => handleEditMed(m)} 
                    className="p-2 flex-1 flex items-center justify-center gap-2 rounded-lg bg-cyan-500/10 text-cyan-600 hover:bg-cyan-500/20 font-bold text-sm"
                  >
                    <Edit2 className="w-4 h-4" /> Edit
                  </button>
                  <button 
                    onClick={() => handleDeleteMed(m.id)} 
                    className="p-2 flex-1 flex items-center justify-center gap-2 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500/20 font-bold text-sm"
                  >
                    <Trash2 className="w-4 h-4" /> Delete
                  </button>
                </div>
              </div>
            ))}
            {filteredMedicinesList.length === 0 && (
              <div className="p-8 text-center text-slate-500">No medicines found.</div>
            )}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-2 mt-6">
              <button 
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className={`px-4 py-2 rounded-lg font-bold text-sm transition-colors ${
                  currentPage === 1 
                    ? "opacity-50 cursor-not-allowed text-slate-400" 
                    : (themeName === 'light' || themeName === 'white' ? "bg-slate-100 hover:bg-slate-200 text-black" : "bg-white/10 hover:bg-white/20 text-white")
                }`}
              >
                Previous
              </button>
              
              <div className="flex items-center gap-1 overflow-x-auto max-w-[200px] sm:max-w-none">
                {Array.from({ length: totalPages }).map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setCurrentPage(i + 1)}
                    className={`w-8 h-8 flex items-center justify-center rounded-lg font-bold text-sm transition-all flex-shrink-0 ${
                      currentPage === i + 1
                        ? "bg-cyan-600 text-white shadow-md"
                        : (themeName === 'light' || themeName === 'white' ? "hover:bg-slate-100 text-slate-600" : "hover:bg-white/10 text-slate-300")
                    }`}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>

              <button 
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className={`px-4 py-2 rounded-lg font-bold text-sm transition-colors ${
                  currentPage === totalPages 
                    ? "opacity-50 cursor-not-allowed text-slate-400" 
                    : (themeName === 'light' || themeName === 'white' ? "bg-slate-100 hover:bg-slate-200 text-black" : "bg-white/10 hover:bg-white/20 text-white")
                }`}
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}

      {/* 2. Add / Edit Medicine */}
      {activeTab === 'add' && (
        <div className={`p-4 sm:p-6 rounded-xl border max-w-2xl mx-auto ${cardStyle}`}>
          <h3 className="text-lg font-bold mb-4">{editingId ? 'Edit Medicine' : 'Add Medicine'}</h3>
          <form onSubmit={handleSaveMed} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={`block mb-1 text-sm ${labelStyle}`}>{type === 'Fees' ? 'Fee Name' : 'Name'}</label>
                <input required value={name} onChange={e=>setName(e.target.value)} className={inputStyle} />
              </div>
              <div>
                <label className={`block mb-1 text-sm ${labelStyle}`}>Type</label>
                <select value={type} onChange={e=>setType(e.target.value)} className={inputStyle}>
                  {medicineTypes.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
                {type === 'Others' && (
                  <input required placeholder="Enter custom type" value={customType} onChange={e=>setCustomType(e.target.value)} className={`mt-2 ${inputStyle}`} />
                )}
              </div>
              {type !== 'Fees' && (
                <div>
                  <label className={`block mb-1 text-sm ${labelStyle}`}>Expiry Date</label>
                  <input required type="date" value={expiry} onChange={e=>setExpiry(e.target.value)} className={inputStyle} />
                </div>
              )}
              <div>
                <label className={`block mb-1 text-sm ${labelStyle}`}>{type === 'Fees' ? 'Fee Amount' : 'MRP Price'}</label>
                <input required type="number" step="0.01" value={price} onChange={e=>setPrice(e.target.value)} className={inputStyle} />
              </div>
              {type !== 'Fees' && (
                <>
                  <div>
                    <label className={`block mb-1 text-sm ${labelStyle}`}>Godown Stock</label>
                    <input required type="number" value={godownStock} onChange={e=>setGodownStock(e.target.value)} className={inputStyle} />
                  </div>
                  <div>
                    <label className={`block mb-1 text-sm ${labelStyle}`}>Pharmacy Stock</label>
                    <input required type="number" value={pharmacyStock} onChange={e=>setPharmacyStock(e.target.value)} className={inputStyle} />
                  </div>
                </>
              )}
            </div>
            <button type="submit" className="w-full bg-cyan-600 text-white py-3 rounded-lg font-bold mt-4">Save Medicine</button>
          </form>
        </div>
      )}

      {/* 3. Purchase Entry */}
      {activeTab === 'purchase' && (
        <div className={`p-4 sm:p-6 rounded-xl border ${cardStyle}`}>
          <h3 className="text-xl font-bold mb-6">Manual Purchase Entry</h3>
          <form onSubmit={handleSavePurchase} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div><label className={`block mb-1 text-sm ${labelStyle}`}>Supplier Name</label><input required value={supplierName} onChange={e=>setSupplierName(e.target.value)} className={inputStyle} /></div>
              <div><label className={`block mb-1 text-sm ${labelStyle}`}>Received Date</label><input required type="date" value={receivedDate} onChange={e=>setReceivedDate(e.target.value)} className={inputStyle} /></div>
              <div><label className={`block mb-1 text-sm ${labelStyle}`}>Received Time</label><input required type="time" value={receivedTime} onChange={e=>setReceivedTime(e.target.value)} className={inputStyle} /></div>
              <div><label className={`block mb-1 text-sm ${labelStyle}`}>Delivered By</label><input required value={deliveredBy} onChange={e=>setDeliveredBy(e.target.value)} placeholder="Lorry / Courier" className={inputStyle} /></div>
              <div><label className={`block mb-1 text-sm ${labelStyle}`}>Vehicle Number</label><input value={vehicleNumber} onChange={e=>setVehicleNumber(e.target.value)} className={inputStyle} /></div>
              <div><label className={`block mb-1 text-sm ${labelStyle}`}>Invoice Number</label><input required value={invoiceNumber} onChange={e=>setInvoiceNumber(e.target.value)} className={inputStyle} /></div>
            </div>
            <div><label className={`block mb-1 text-sm ${labelStyle}`}>Remarks</label><input value={remarks} onChange={e=>setRemarks(e.target.value)} className={inputStyle} /></div>

            <div className="pt-4 border-t border-slate-700/20">
              <h4 className="font-bold mb-4">Stock Items</h4>
              {purchaseItems.map((item, idx) => (
                <div key={idx} className="flex flex-wrap items-end gap-3 mb-3 p-3 bg-slate-800/5 rounded-lg">
                  <div className="flex-1 min-w-[200px]">
                    <label className="block text-xs mb-1">Medicine (Select or New)</label>
                    <select 
                      className={inputStyle}
                      value={item.medicineId || ''}
                      onChange={e => {
                        const m = medicines.find(x => x.id.toString() === e.target.value);
                        const newI = [...purchaseItems];
                        if (m) {
                          newI[idx].medicineId = m.id;
                          newI[idx].medicineName = m.medicineName;
                          newI[idx].medicineType = m.medicineType || 'Tablet';
                        } else {
                          newI[idx].medicineId = '';
                        }
                        setPurchaseItems(newI);
                      }}
                    >
                      <option value="">-- Custom Medicine --</option>
                      {medicines.map(m => <option key={m.id} value={m.id}>{m.medicineName}</option>)}
                    </select>
                  </div>
                  {!item.medicineId && (
                    <div className="flex-1 min-w-[150px]">
                      <label className="block text-xs mb-1">Medicine Name</label>
                      <input required value={item.medicineName} onChange={e => {
                        const newI = [...purchaseItems]; newI[idx].medicineName = e.target.value; setPurchaseItems(newI);
                      }} className={inputStyle} />
                    </div>
                  )}
                  <div className="w-32">
                    <label className="block text-xs mb-1">Type</label>
                    <select value={medicineTypes.includes(item.medicineType) ? item.medicineType : 'Others'} onChange={e => {
                      const newI = [...purchaseItems]; newI[idx].medicineType = e.target.value; setPurchaseItems(newI);
                    }} className={inputStyle}>
                      {medicineTypes.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                    {(!medicineTypes.includes(item.medicineType) || item.medicineType === 'Others') && (
                      <input 
                        required 
                        placeholder="Custom Type" 
                        value={item.medicineType === 'Others' ? '' : item.medicineType} 
                        onChange={e => {
                          const newI = [...purchaseItems]; newI[idx].medicineType = e.target.value || 'Others'; setPurchaseItems(newI);
                        }} 
                        className={`mt-1 ${inputStyle} py-1 text-xs`} 
                      />
                    )}
                  </div>
                  <div className="w-24">
                    <label className="block text-xs mb-1">Qty</label>
                    <input required type="number" min="1" value={item.quantity} onChange={e => {
                      const newI = [...purchaseItems]; newI[idx].quantity = parseInt(e.target.value)||0; 
                      newI[idx].totalPrice = newI[idx].quantity * parseFloat(newI[idx].unitPrice||0);
                      setPurchaseItems(newI);
                    }} className={inputStyle} />
                  </div>
                  <div className="w-28">
                    <label className="block text-xs mb-1">Unit Price</label>
                    <input required type="number" step="0.01" value={item.unitPrice} onChange={e => {
                      const newI = [...purchaseItems]; newI[idx].unitPrice = e.target.value;
                      newI[idx].totalPrice = newI[idx].quantity * parseFloat(e.target.value||0);
                      setPurchaseItems(newI);
                    }} className={inputStyle} />
                  </div>
                  <div className="w-32 font-bold p-2 text-right">
                    ₹{item.totalPrice.toFixed(2)}
                  </div>
                  <button type="button" onClick={() => setPurchaseItems(purchaseItems.filter((_, i) => i !== idx))} className="p-2 text-red-500"><Trash2 className="w-4 h-4" /></button>
                </div>
              ))}
              <button type="button" onClick={() => setPurchaseItems([...purchaseItems, { medicineId: '', medicineName: '', medicineType: 'Tablet', quantity: 1, unitPrice: 0, totalPrice: 0 }])} className="text-cyan-600 font-bold text-sm flex items-center gap-1"><Plus className="w-4 h-4"/> Add Item</button>
            </div>
            <div className="text-right text-xl font-bold pt-4 border-t border-slate-700/20">
              Total Purchase Amount: ₹{purchaseItems.reduce((s, i) => s + parseFloat(i.totalPrice||0), 0).toFixed(2)}
            </div>
            <button type="submit" className="w-full bg-cyan-600 text-white py-3 rounded-lg font-bold">Save Purchase Entry</button>
          </form>
        </div>
      )}

      {/* 4. Purchase History */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          {purchases.map(p => (
            <div key={p.id} className={`p-4 rounded-xl border ${cardStyle}`}>
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h4 className="font-bold text-lg">{p.supplierName}</h4>
                  <p className="text-sm opacity-70">Invoice: {p.invoiceNumber} | Date: {new Date(p.receivedDate).toLocaleDateString()} {((t) => { if (!t) return ''; const [h, m] = t.split(':'); const date = new Date(); date.setHours(parseInt(h, 10)); date.setMinutes(parseInt(m, 10)); return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }); })(p.receivedTime)}</p>
                  <p className="text-sm opacity-70">Delivered By: {p.deliveredBy} {p.vehicleNumber ? `(${p.vehicleNumber})` : ''}</p>
                </div>
                <div className="text-right">
                  <div className="font-bold text-cyan-600 text-xl">₹{parseFloat(p.totalAmount).toFixed(2)}</div>
                </div>
              </div>
              <div className="bg-slate-800/10 rounded-lg p-3 overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="opacity-70"><th className="pb-2">Medicine</th><th className="pb-2">Type</th><th className="pb-2 text-right">Qty</th><th className="pb-2 text-right">Total Price</th></tr>
                  </thead>
                  <tbody>
                    {p.items?.map((i: any) => (
                      <tr key={i.id}><td className="py-1 font-medium">{i.medicineName}</td><td>{i.medicineType}</td><td className="text-right">{i.quantity}</td><td className="text-right">₹{parseFloat(i.totalPrice).toFixed(2)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
          {purchases.length === 0 && <p className="text-center opacity-50 py-10">No purchase history found.</p>}
        </div>
      )}

      {/* 6. Reports */}
      {activeTab === 'reports' && (
        <div className={`p-6 rounded-xl border ${cardStyle}`}>
          <h3 className="text-xl font-bold mb-6">Stock Purchase Reports</h3>
          <div className="flex flex-wrap gap-4 items-end mb-6 border-b border-slate-500/10 pb-6">
            <div>
              <label className="block mb-2 text-sm font-semibold">Report Period</label>
              <select value={reportType} onChange={(e: any) => setReportType(e.target.value)} className={inputStyle}>
                {['Daily', 'Weekly', 'Monthly', 'Yearly'].map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <button onClick={generateReportPDF} className="bg-cyan-600 text-white px-6 py-2 rounded-lg font-bold flex items-center gap-2 h-10">
              <Download className="w-4 h-4" /> Generate PDF Report
            </button>
          </div>

          <div className="overflow-x-auto mt-4 rounded-xl border border-slate-500/10">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead>
                <tr className="bg-slate-800/10 text-xs uppercase opacity-70 border-b border-slate-500/10">
                  <th className="p-4">Supplier Name</th>
                  <th className="p-4">Invoice Number</th>
                  <th className="p-4">Purchase Date</th>
                  <th className="p-4">Purchase Time</th>
                  <th className="p-4 text-center">Medicine Count</th>
                  <th className="p-4 text-right">Total Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/20">
                {filteredPurchases.map(p => (
                  <tr key={p.id} className="hover:bg-slate-800/5">
                    <td className="p-4 font-bold">{p.supplierName}</td>
                    <td className="p-4 font-mono text-cyan-500">{p.invoiceNumber}</td>
                    <td className="p-4">{new Date(p.receivedDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                    <td className="p-4 font-mono">{((t) => { if (!t) return ''; const [h, m] = t.split(':'); const date = new Date(); date.setHours(parseInt(h, 10)); date.setMinutes(parseInt(m, 10)); return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }); })(p.receivedTime)}</td>
                    <td className="p-4 text-center font-bold">{p.items?.length || 0}</td>
                    <td className="p-4 text-right font-bold text-emerald-500">₹{parseFloat(p.totalAmount || '0').toFixed(2)}</td>
                  </tr>
                ))}
                {filteredPurchases.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-8 text-center opacity-50">No purchases found for the selected period.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
}
