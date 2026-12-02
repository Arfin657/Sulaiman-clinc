const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const putMedStart = code.indexOf('app.put("/api/medicines/:id", authenticateToken, async (req, res) => {');
const delMedStart = code.indexOf('app.get("/api/stock-history", authenticateToken, async (req, res) => {');

const putMedCode = code.substring(putMedStart, delMedStart);

const customPutMed = `app.put("/api/medicines/:id", authenticateToken, async (req, res) => {
    try {
      const { id } = req.params;
      const updated = req.body;
      const user = updated.user || null;
      
      const updatedMed = await db.transaction(async (tx) => {
        const [oldMed] = await tx.select().from(medicines).where(eq(medicines.id, parseInt(id, 10)));
        if (!oldMed) throw new Error("Medicine not found");
        
        const updateData: any = {};
        if (updated.medicineName !== undefined) updateData.medicineName = updated.medicineName;
        if (updated.medicineType !== undefined) updateData.medicineType = updated.medicineType;
        if (updated.expiryDate !== undefined) {
          let parsedExpiry = new Date(updated.expiryDate);
          if (isNaN(parsedExpiry.getTime())) {
            parsedExpiry = new Date("2099-12-31");
          }
          updateData.expiryDate = parsedExpiry;
        }
        if (updated.mrpPrice !== undefined) {
          updateData.mrpPrice = (parseFloat(String(updated.mrpPrice)) || 0).toFixed(2);
        }
        
        let stockDiff = 0;
        let godownStockDiff = 0;
        
        if (updated.stockQuantity !== undefined) {
          const newStock = parseInt(updated.stockQuantity, 10) || 0;
          stockDiff = newStock - oldMed.stockQuantity;
          updateData.stockQuantity = newStock;
        }
        
        if (updated.godownStock !== undefined) {
          const newGStock = parseInt(updated.godownStock, 10) || 0;
          godownStockDiff = newGStock - (oldMed.godownStock || 0);
          updateData.godownStock = newGStock;
        }
        
        updateData.updatedAt = new Date();
        
        const [savedMed] = await tx.update(medicines).set(updateData).where(eq(medicines.id, parseInt(id, 10))).returning();
        
        if (stockDiff !== 0) {
           await tx.insert(inventoryTransactions).values({
            medicineId: savedMed.id,
            medicineName: savedMed.medicineName,
            transactionType: stockDiff > 0 ? 'Addition' : 'Deduction',
            quantity: Math.abs(stockDiff),
            transactionDate: new Date(),
            remarks: 'Manual Stock Update',
            createdBy: updated.updatedBy || null
          });
        }
        
        if (stockDiff !== 0 || godownStockDiff !== 0) {
          await tx.insert(stockHistory).values({
            medicineId: savedMed.id,
            medicineName: savedMed.medicineName,
            oldStock: oldMed.stockQuantity,
            newStock: savedMed.stockQuantity,
            addedStock: stockDiff,
            oldGodownStock: oldMed.godownStock || 0,
            newGodownStock: savedMed.godownStock || 0,
            addedGodownStock: godownStockDiff,
            updatedBy: updated.updatedBy || null,
            updatedByName: user?.fullName || 'Unknown',
            updatedByRole: user?.role || 'Unknown',
            createdAt: new Date()
          });
        }
        
        if (updateData.stockQuantity !== undefined && updateData.stockQuantity < 10 && !isFeeItemData(savedMed.medicineName || '', savedMed.medicineType || '')) {
           await tx.insert(notifications).values({
            title: 'Low Stock Alert',
            message: \`Medicine "\${savedMed.medicineName}" stock manually updated and is now low (\${updateData.stockQuantity} units left).\`,
            type: 'low_stock',
            createdAt: new Date()
          });
        }
        
        return savedMed;
      });
      
      const verifiedRole = user?.role ? (user.role.charAt(0).toUpperCase() + user.role.slice(1).toLowerCase()) : 'Doctor';
      await logActivity(updated.updatedBy || null, verifiedRole, \`Updated medicine \${updatedMed.medicineName}\`, req);
      
      return res.json(updatedMed);
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });\n\n  `;

code = code.replace(putMedCode, customPutMed);
fs.writeFileSync('server.ts', code);
