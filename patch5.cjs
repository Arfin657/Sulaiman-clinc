const fs = require('fs');
let code = fs.readFileSync('src/views/StocksView.tsx', 'utf8');
code = code.replace(`                              <th className="p-3">Unit Price</th>\n`, "");
code = code.replace(`                                <td className="p-3">₹{item.unitPrice.toFixed(2)}</td>\n`, "");
fs.writeFileSync('src/views/StocksView.tsx', code);
