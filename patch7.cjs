const fs = require('fs');
let code = fs.readFileSync('src/views/StocksView.tsx', 'utf8');
code = code.replace("mrp: parseFloat(item.mrp || '0'),", "mrp: parseFloat(item.mrp || item.unitPrice || '0'),");
code = code.replace("₹{parseFloat(i.mrp || '0').toFixed(2)}", "₹{parseFloat(i.mrp || i.unitPrice || '0').toFixed(2)}");
fs.writeFileSync('src/views/StocksView.tsx', code);
