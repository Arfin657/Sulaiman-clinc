const fs = require('fs');
let code = fs.readFileSync('src/views/StocksView.tsx', 'utf8');
code = code.replace("totalPrice: qty * mrp", "totalPrice: mrp");
fs.writeFileSync('src/views/StocksView.tsx', code);
