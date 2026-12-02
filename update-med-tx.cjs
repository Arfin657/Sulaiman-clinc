const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const postMedStart = code.indexOf('app.post("/api/medicines", authenticateToken, async (req, res) => {');
const putMedStart = code.indexOf('app.put("/api/medicines/:id", authenticateToken, async (req, res) => {');

const postMedCode = code.substring(postMedStart, putMedStart);

const customPostMed = `app.post("/api/medicines", authenticateToken, async (req, res) => {
    try {
      const { name, expiry, price, stock, godownStock, type, createdBy, user } = req.body;
      const stockInt = parseInt(stock, 10) || 0;
      const godownStockInt = parseInt(godownStock, 10) || 0;
      
      let parsedExpiry = new Date(expiry);
      if (isNaN(parsedExpiry.getTime())) {
        parsedExpiry = new Date("2099-12-31");
      }
      const priceVal = parseFloat(String(price)) || 0;
      const parsedPrice = priceVal.toFixed(2);
      
      const newMed = await db.transaction(async (tx) => {
        const [insertedMed] = await tx.insert(medicines).values({
          medicineName: name || 'Unknown',
          medicineType: type || null,
          expiryDate: parsedExpiry,
          mrpPrice: parsedPrice,
          stockQuantity: stockInt,
          godownStock: godownStockInt,
          createdBy: createdBy || null
        }).returning();
        
        // Log transaction
        await tx.insert(inventoryTransactions).values({
          medicineId: insertedMed.id,
          medicineName: insertedMed.medicineName,
          transactionType: 'Addition',
          quantity: stockInt,
          transactionDate: new Date(),
          remarks: 'Initial Stock',
          createdBy: createdBy || null
        });
        
        // Log to history
        await tx.insert(stockHistory).values({
          medicineId: insertedMed.id,
          medicineName: insertedMed.medicineName,
          oldStock: 0,
          newStock: stockInt,
          addedStock: stockInt,
          oldGodownStock: 0,
          newGodownStock: godownStockInt,
          addedGodownStock: godownStockInt,
          updatedBy: createdBy || null,
          updatedByName: user?.fullName || 'Unknown',
          updatedByRole: user?.role || 'Unknown',
          createdAt: new Date()
        });
        
        if (stockInt < 10 && !isFeeItemData(insertedMed.medicineName || '', insertedMed.medicineType || '')) {
          await tx.insert(notifications).values({
            title: 'Low Stock Alert',
            message: \`Medicine "\${insertedMed.medicineName}" was added but has low stock (\${stockInt} units).\`,
            type: 'low_stock',
            createdAt: new Date()
          });
        }
        
        return insertedMed;
      });
      
      const verifiedRole = user?.role ? (user.role.charAt(0).toUpperCase() + user.role.slice(1).toLowerCase()) : 'Doctor';
      await logActivity(createdBy || null, verifiedRole, \`Added new medicine \${newMed.medicineName}\`, req);
      
      return res.status(201).json(newMed);
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });\n\n  `;

code = code.replace(postMedCode, customPostMed);
fs.writeFileSync('server.ts', code);
