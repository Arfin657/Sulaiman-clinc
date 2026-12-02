const fs = require('fs');
let code = fs.readFileSync('src/utils/pdfGenerator.ts', 'utf8');
code = code.replace("    `Rs. ${parseFloat(item.unitPrice || '0').toFixed(2)}`,\n", "");
code = code.replace("'S.No', 'Medicine Name', 'Medicine Type', 'Packs', 'Quantity', 'Unit Purchase Price', 'MRP', 'Product Total Amount'", "'S.No', 'Medicine Name', 'Medicine Type', 'Packs', 'Quantity', 'MRP', 'Product Total Amount'");
fs.writeFileSync('src/utils/pdfGenerator.ts', code);
