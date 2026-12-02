const fs = require('fs');
let content = fs.readFileSync('src/utils/pdfGenerator.ts', 'utf-8');

const replacement = `  // Calculations for Summary (using exact user values, no arbitrary multiplication)
  const totalProducts = (purchase.items || []).length;
  const totalPacks = (purchase.items || []).reduce((sum: number, item: any) => sum + (!isNaN(parseInt(item.pack)) ? parseInt(item.pack) : 0), 0);
  const totalQuantity = (purchase.items || []).reduce((sum: number, item: any) => sum + parseInt(item.quantity || '0', 10), 0);
  
  const productSubtotal = (purchase.items || []).reduce((sum: number, item: any) => sum + parseFloat(item.totalPrice || '0'), 0);
  const gstAmount = parseFloat(purchase.gstAmount || '0');
  const discountAmount = parseFloat(purchase.discountAmount || '0');
  const grandTotal = parseFloat(purchase.totalAmount || '0');

  // Purchase Summary Box (Bottom Right)
  doc.setFillColor(248, 250, 252); // slate-50
  doc.setDrawColor(226, 232, 240); // slate-200
  doc.roundedRect(115, finalY + 5, 81, 55, 3, 3, "FD");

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
  doc.text("Total Quantity / Packs:", 120, currentY);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 23, 42);
  doc.text(\`\${totalQuantity} / \${totalPacks}\`, 185, currentY, { align: 'right' });
  currentY += 6;

  doc.setFont("helvetica", "normal");
  doc.setTextColor(100, 116, 139);
  doc.text("Product Subtotal:", 120, currentY);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 23, 42);
  doc.text(\`Rs. \${productSubtotal.toFixed(2)}\`, 185, currentY, { align: 'right' });
  currentY += 6;

  doc.setFont("helvetica", "normal");
  doc.setTextColor(100, 116, 139);
  doc.text("GST Amount:", 120, currentY);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(16, 185, 129); // emerald-500
  doc.text(\`+ Rs. \${gstAmount.toFixed(2)}\`, 185, currentY, { align: 'right' });
  currentY += 6;

  doc.setFont("helvetica", "normal");
  doc.setTextColor(100, 116, 139);
  doc.text("Discount Amount:", 120, currentY);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(244, 63, 94); // rose-500
  doc.text(\`- Rs. \${discountAmount.toFixed(2)}\`, 185, currentY, { align: 'right' });

  doc.line(115, currentY + 3, 196, currentY + 3);
  currentY += 10;
  
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text("Final Total Amount:", 120, currentY);
  doc.setTextColor(16, 185, 129); // emerald-500
  doc.text(\`Rs. \${grandTotal.toFixed(2)}\`, 185, currentY, { align: 'right' });
};`;

// Use regex to replace everything from "// Calculations for Summary" up to "};" before "export const generatePurchasePDF"
const startStr = "// Calculations for Summary";
const endStr = "export const generatePurchasePDF";
const startIndex = content.indexOf(startStr);
const endIndex = content.indexOf(endStr);

if (startIndex !== -1 && endIndex !== -1) {
  const finalContent = content.substring(0, startIndex) + replacement + "\n\n" + content.substring(endIndex);
  fs.writeFileSync('src/utils/pdfGenerator.ts', finalContent);
} else {
  console.log("Could not find boundaries.");
}
