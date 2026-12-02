const fs = require('fs');
let code = fs.readFileSync('src/views/StocksView.tsx', 'utf8');
code = code.replace("        setSupplierName('');\n", "");
code = code.replace("        setRemarks('');\n", "");
fs.writeFileSync('src/views/StocksView.tsx', code);
