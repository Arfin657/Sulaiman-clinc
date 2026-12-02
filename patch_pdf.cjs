const fs = require('fs');
let code = fs.readFileSync('src/utils/pdfGenerator.ts', 'utf8');

const oldTableData = `  const tableData = (purchase.items || []).map((item: any, i: number) => [
    i + 1,
    item.medicineName,
    item.medicineType || 'N/A',
    item.pack || 'N/A',
    item.quantity,
    \`Rs. \${parseFloat(item.mrp || '0').toFixed(2)}\`,
    \`Rs. \${parseFloat(item.totalPrice || '0').toFixed(2)}\`
  ]);

  autoTable(doc, {
    startY: startY,
    head: [['S.No', 'Medicine Name', 'Medicine Type', 'Packs', 'Quantity', 'MRP', 'Product Total Amount']],`;

const newTableData = `  const tableData = (purchase.items || []).map((item: any, i: number) => [
    i + 1,
    item.medicineName,
    item.medicineType || 'N/A',
    item.pack || 'N/A',
    item.quantity,
    item.expiryDate ? format(new Date(item.expiryDate), 'dd MMM yyyy') : 'N/A',
    \`Rs. \${parseFloat(item.mrp || '0').toFixed(2)}\`,
    \`Rs. \${parseFloat(item.unitPrice || '0').toFixed(2)}\`,
    \`Rs. \${parseFloat(item.totalPrice || '0').toFixed(2)}\`
  ]);

  autoTable(doc, {
    startY: startY,
    head: [['S.No', 'Medicine Name', 'Medicine Type', 'Pack', 'Quantity', 'Expiry Date', 'MRP', 'Unit Purchase Price', 'Total Amount']],`;

code = code.replace(oldTableData, newTableData);
fs.writeFileSync('src/utils/pdfGenerator.ts', code);
