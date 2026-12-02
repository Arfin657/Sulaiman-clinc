const fs = require('fs');
let code = fs.readFileSync('src/views/StocksView.tsx', 'utf8');
code = code.replace(`                              <th className="py-2">Unit Price</th>\n`, "");
code = code.replace(`                                <td className="py-2">₹{parseFloat(i.unitPrice || '0').toFixed(2)}</td>\n`, "");
fs.writeFileSync('src/views/StocksView.tsx', code);
