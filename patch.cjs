const fs = require('fs');
let code = fs.readFileSync('src/views/StocksView.tsx', 'utf8');
code = code.replace("    const price = parseFloat(pMedPrice) || 0;\n", "");
code = code.replace("      unitPrice: price,\n      mrp: mrp,\n      totalPrice: qty * price", "      unitPrice: mrp,\n      mrp: mrp,\n      totalPrice: qty * mrp");
code = code.replace("    setPMedPrice('');\n", "");
fs.writeFileSync('src/views/StocksView.tsx', code);
