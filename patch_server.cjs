const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const oldCode = `      const list = await db.select().from(purchases).orderBy(desc(purchases.createdAt));
      const itemsList = await db.select().from(purchaseItems);
      
      const purchasesWithItems = list.map(p => ({
        ...p,
        items: itemsList.filter(i => i.purchaseId === p.id)
      }));`;

const newCode = `      const list = await db.select().from(purchases).orderBy(desc(purchases.createdAt));
      const itemsList = await db.select().from(purchaseItems);
      const allMedicines = await db.select().from(medicines);
      
      const purchasesWithItems = list.map(p => ({
        ...p,
        items: itemsList.filter(i => i.purchaseId === p.id).map(i => {
          const m = allMedicines.find(med => med.id === i.medicineId);
          return {
            ...i,
            expiryDate: m ? m.expiryDate : null
          };
        })
      }));`;

code = code.replace(oldCode, newCode);
fs.writeFileSync('server.ts', code);
