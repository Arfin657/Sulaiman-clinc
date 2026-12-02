const fs = require('fs');
let code = fs.readFileSync('src/views/StocksView.tsx', 'utf8');
code = code.replace(`                      <div>
                        <label className="block text-xs uppercase font-bold text-slate-500 mb-1">Unit Price (₹)</label>
                        <input type="number" step="0.01" value={pMedPrice} onChange={e=>setPMedPrice(e.target.value)} className={inputClass} placeholder="Price" />
                      </div>\n`, "");
code = code.replace('md:col-span-8', 'md:col-span-7');
fs.writeFileSync('src/views/StocksView.tsx', code);
