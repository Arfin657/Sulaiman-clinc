import re

with open('src/views/StocksView.tsx', 'r') as f:
    content = f.read()

content = content.replace('''                      <div>
                      </div>
                      <div>
                        <label className="block text-xs uppercase font-bold text-slate-500 mb-1">Product Amount (₹)</label>
                        <input type="number" step="0.01" value={pMedPrice} onChange={e=>setPMedPrice(e.target.value)} className={inputClass} placeholder="Amount" />
                        <label className="block text-xs uppercase font-bold text-slate-500 mb-1">MRP (₹)</label>
                        <input type="number" step="0.01" value={pMedMrp} onChange={e=>setPMedMrp(e.target.value)} className={inputClass} placeholder="MRP" />
                      </div>''', '''                      <div>
                        <label className="block text-xs uppercase font-bold text-slate-500 mb-1">Product Amount (₹)</label>
                        <input type="number" step="0.01" value={pMedPrice} onChange={e=>setPMedPrice(e.target.value)} className={inputClass} placeholder="Amount" />
                      </div>
                      <div>
                        <label className="block text-xs uppercase font-bold text-slate-500 mb-1">MRP (₹)</label>
                        <input type="number" step="0.01" value={pMedMrp} onChange={e=>setPMedMrp(e.target.value)} className={inputClass} placeholder="MRP" />
                      </div>''')

with open('src/views/StocksView.tsx', 'w') as f:
    f.write(content)

