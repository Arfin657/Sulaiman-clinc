const fs = require('fs');
let code = fs.readFileSync('src/views/StocksView.tsx', 'utf8');
code = code.replace("  const [pMedPrice, setPMedPrice] = useState('');\n", "");
fs.writeFileSync('src/views/StocksView.tsx', code);
