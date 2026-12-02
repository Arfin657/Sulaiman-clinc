const fs = require('fs');
const content = fs.readFileSync('src/utils/pdfGenerator.ts', 'utf8');

const drawPurchaseContent = `const drawSinglePurchase = (doc: any, purchase: any, logoBase64: string | null) => {
  // Logo & Letterhead Header
  if (logoBase64) {
    doc.addImage(logoBase64, 'PNG', 14, 12, 22, 22);
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(15, 23, 42); // slate-900
  doc.text("SULAIMAN CLINIC", 40, 18);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105); // slate-600
  doc.text("GH ROAD, RAMANATHAPURAM", 40, 23);
  doc.text("Ph: 9443986597 / 04567 314977", 40, 27);

  // Doctors on the right
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text("Dr. M. Shahul Hameed Badhusa", 196, 18, { align: 'right' });
  doc.text("Dr. S. Rajathy Fathima", 196, 23, { align: 'right' });

  // Separator
  doc.setDrawColor(226, 232, 240); // slate-200
  doc.setLineWidth(0.5);
  doc.line(14, 34, 196, 34);

  // Purchase Title
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text("PURCHASE INVOICE", 14, 42);

  // Two-Column Metadata section (Invoice details)
  doc.setFillColor(248, 250, 252); // slate-50
  doc.setDrawColor(226, 232, 240); // slate-200
  doc.roundedRect(14, 46, 182, 34, 3, 3, "FD");

  // Left Section (Bill To / Supplier)
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139); // slate-500
  doc.text("BILL TO (CLINIC):", 18, 51);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 23, 42);
  doc.text("SULAIMAN CLINIC", 18, 56);
  doc.setFont("helvetica", "normal");
  doc.text("GH Road, Ramanathapuram", 18, 60);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(100, 116, 139);
  doc.text("SUPPLIER / VENDOR:", 18, 67);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 23, 42);
  doc.text(purchase.companyName || 'N/A', 18, 72);

  // Right Section (Invoice metadata)
  const formattedDate = purchase.receivedDate ? format(new Date(purchase.receivedDate), 'dd MMM yyyy') : 'N/A';
  let formattedTime = 'N/A';
  if (purchase.receivedTime) {
    const [h, m] = purchase.receivedTime.split(':');
    if (h && m) {
      const d = new Date();
      d.setHours(parseInt(h, 10));
      d.setMinutes(parseInt(m, 10));
      formattedTime = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
    }
  }

  doc.setFont("helvetica", "normal");
  doc.setTextColor(100, 116, 139);
  doc.text("Invoice Number:", 115, 51);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 23, 42);
  doc.text(purchase.invoiceNumber || 'N/A', 145, 51);

  doc.setFont("helvetica", "normal");
  doc.setTextColor(100, 116, 139);
  doc.text("Received Date:", 115, 56);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 23, 42);
  doc.text(formattedDate, 145, 56);

  doc.setFont("helvetica", "normal");
  doc.setTextColor(100, 116, 139);
  doc.text("Received Time:", 115, 60);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 23, 42);
  doc.text(formattedTime, 145, 60);

  doc.setFont("helvetica", "normal");
  doc.setTextColor(100, 116, 139);
  doc.text("Delivered By:", 115, 65);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 23, 42);
  doc.text(purchase.deliveredBy || 'N/A', 145, 65);

  if (purchase.vehicleNumber) {
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 116, 139);
    doc.text("Vehicle Number:", 115, 70);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text(purchase.vehicleNumber, 145, 70);
  }

  // Table Data
  const tableData = (purchase.items || []).map((item: any, i: number) => {
    const expiryFormatted = item.expiryDate ? format(new Date(item.expiryDate), 'dd MMM yyyy') : 'N/A';
    return [
      i + 1,
      item.medicineName,
      item.medicineType || 'N/A',
      item.pack || 'N/A',
      item.quantity,
      expiryFormatted,
      \`Rs. \${parseFloat(item.mrp || '0').toFixed(2)}\`,
      \`Rs. \${parseFloat(item.unitPrice || '0').toFixed(2)}\`,
      \`Rs. \${parseFloat(item.totalPrice || '0').toFixed(2)}\`
    ];
  });

  autoTable(doc, {
    startY: 86,
    head: [['S.No', 'Medicine Name', 'Medicine Type', 'Pack', 'Quantity', 'Expiry Date', 'MRP', 'Unit Purchase Price', 'Total Amount']],
    body: tableData,
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontStyle: 'bold', fontSize: 8 },
    styles: { fontSize: 7.5, cellPadding: 2 },
    columnStyles: {
      0: { cellWidth: 10 },  // S.No
      1: { cellWidth: 42 },  // Medicine Name
      2: { cellWidth: 22 },  // Medicine Type
      3: { cellWidth: 15 },  // Pack
      4: { cellWidth: 15 },  // Quantity
      5: { cellWidth: 22 },  // Expiry Date
      6: { cellWidth: 18 },  // MRP
      7: { cellWidth: 18 },  // Unit Purchase Price
      8: { cellWidth: 20 }   // Total Amount
    }
  });

  let finalY = (doc as any).lastAutoTable ? (doc as any).lastAutoTable.finalY : 96;
  if (finalY > 245) {
    doc.addPage();
    finalY = 20;
  }

  // Calculations for Summary (using exact user values, no arbitrary multiplication)
  const totalProducts = (purchase.items || []).length;
  const totalPacks = (purchase.items || []).reduce((sum: number, item: any) => sum + (!isNaN(parseInt(item.pack)) ? parseInt(item.pack) : 0), 0);
  const totalQuantity = (purchase.items || []).reduce((sum: number, item: any) => sum + parseInt(item.quantity || '0', 10), 0);
  const grandTotal = parseFloat(purchase.totalAmount || '0');

  // Purchase Summary Box (Bottom Right)
  doc.setFillColor(248, 250, 252); // slate-50
  doc.setDrawColor(226, 232, 240); // slate-200
  doc.roundedRect(115, finalY + 5, 81, 35, 3, 3, "FD");

  let currentY = finalY + 11;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);

  doc.text("Total Products:", 120, currentY);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 23, 42);
  doc.text(\`\${totalProducts}\`, 185, currentY, { align: 'right' });

  currentY += 6;
  doc.setFont("helvetica", "normal");
  doc.setTextColor(100, 116, 139);
  doc.text("Total Packs:", 120, currentY);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 23, 42);
  doc.text(\`\${totalPacks}\`, 185, currentY, { align: 'right' });

  currentY += 6;
  doc.setFont("helvetica", "normal");
  doc.setTextColor(100, 116, 139);
  doc.text("Total Quantity:", 120, currentY);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 23, 42);
  doc.text(\`\${totalQuantity}\`, 185, currentY, { align: 'right' });

  doc.line(115, currentY + 3, 196, currentY + 3);

  currentY += 10;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text("Grand Total Amount:", 120, currentY);
  doc.setTextColor(16, 185, 129); // emerald-500
  doc.text(\`Rs. \${grandTotal.toFixed(2)}\`, 185, currentY, { align: 'right' });
};

export const generatePurchasePDF = async (purchase: any, logoUrl: string) => {
  const doc = new jsPDF({ compress: true, format: 'a4', unit: 'mm' });
  const logoBase64 = await getLogoBase64(logoUrl);
  
  drawSinglePurchase(doc, purchase, logoBase64);
  
  doc.save(\`Purchase_Invoice_\${purchase.invoiceNumber || 'Unknown'}.pdf\`);
};

export const generatePurchaseListPDF = async (purchases: any[], logoUrl: string) => {
  const doc = new jsPDF({ compress: true, format: 'a4', unit: 'mm' });
  const logoBase64 = await getLogoBase64(logoUrl);

  if (purchases.length === 0) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text("No purchases found for the selected date range.", 14, 20);
    doc.save("Purchase_List.pdf");
    return;
  }

  purchases.forEach((purchase, index) => {
    if (index > 0) {
      doc.addPage();
    }
    drawSinglePurchase(doc, purchase, logoBase64);
  });
  
  doc.save("Purchase_List.pdf");
};
`;

const startIndex = content.indexOf('export const generatePurchasePDF');
if (startIndex !== -1) {
  const newContent = content.substring(0, startIndex) + drawPurchaseContent;
  fs.writeFileSync('src/utils/pdfGenerator.ts', newContent);
  console.log('Patched pdfGenerator.ts');
} else {
  console.log('Could not find generatePurchasePDF');
}
