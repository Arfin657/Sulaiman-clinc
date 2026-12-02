const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const postBillingStart = code.indexOf('app.post("/api/billing", authenticateToken, async (req, res) => {');
const putBillingStart = code.indexOf('app.put("/api/billing/:id", authenticateToken, async (req, res) => {');
const delBillingStart = code.indexOf('app.delete("/api/billing/:id", authenticateToken, async (req, res) => {');

const postCode = code.substring(postBillingStart, putBillingStart);

// Let's create a custom post API string
const customPost = `app.post("/api/billing", authenticateToken, async (req, res) => {
    try {
      const { patientName, mobileNumber, age, gender, doctorName, totalAmount, discount, amountPaid, balanceAmount, cashAmount, upiAmount, paymentMethod, items, createdBy, role, createdByName: reqCreatedByName, createdByRole: reqCreatedByRole } = req.body;
      
      const newBill = await db.transaction(async (tx) => {
        let createdByName = null;
        let createdByRole = role || null;
        if (createdBy) {
          const [usr] = await tx.select().from(users).where(eq(users.id, createdBy));
          if (usr) {
            createdByName = usr.fullName;
            if (!createdByRole) createdByRole = usr.role;
          }
        }
        
        const [insertedBill] = await tx.insert(bills).values({
          billNumber: \`TEMP-\${Date.now()}-\${Math.random()}\`,
          patientName,
          mobileNumber,
          age,
          gender,
          doctorName,
          totalAmount: String(totalAmount),
          discount: String(discount || 0),
          amountPaid: String(amountPaid || 0),
          balanceAmount: String(balanceAmount || 0),
          cashAmount: String(cashAmount || 0),
          upiAmount: String(upiAmount || 0),
          paymentMethod: paymentMethod === 'UPI' ? 'UPI' : (paymentMethod === 'Mixed' ? 'Mixed' : 'Cash'),
          createdBy: createdBy || null,
          createdByName: createdByName,
          createdByRole: createdByRole,
          createdAt: req.body.billingDate 
            ? (() => { 
                const d = new Date(req.body.billingDate); 
                const now = new Date(); 
                d.setHours(now.getHours(), now.getMinutes(), now.getSeconds()); 
                return d; 
              })() 
            : new Date()
        }).returning();
        
        const billNo = \`BL-\${String(insertedBill.id).padStart(3, '0')}\`;
        await tx.update(bills).set({ billNumber: billNo }).where(eq(bills.id, insertedBill.id));
        insertedBill.billNumber = billNo;
        
        // Log bill generated notification
        await tx.insert(notifications).values({
          title: 'Bill Generated Alert',
          message: \`Invoice \${billNo} of ₹\${totalAmount} generated for \${patientName}.\`,
          type: 'bill_generated',
          createdAt: new Date()
        });
        
        if (items && Array.isArray(items)) {
          for (const item of items) {
            const medId = parseInt(item.medicineId, 10);
            await tx.insert(billingItems).values({
              billId: insertedBill.id,
              medicineId: medId,
              medicineName: item.medicineName,
              quantity: item.quantity,
              unitPrice: String(item.unitPrice),
              amount: String(item.amount)
            });
            
            // update medicine stocks
            const [med] = await tx.select().from(medicines).where(eq(medicines.id, medId));
            if (med) {
              const newStock = Math.max(0, med.stockQuantity - item.quantity);
              await tx.update(medicines).set({ stockQuantity: newStock }).where(eq(medicines.id, medId));
              
              if (newStock < 10 && !isFeeItemData(med.medicineName || '', med.medicineType || '')) {
                await tx.insert(notifications).values({
                  title: 'Low Stock Alert',
                  message: \`Medicine "\${med.medicineName}" has run low on stock (\${newStock} units left) after Invoice \${billNo}.\`,
                  type: 'low_stock',
                  createdAt: new Date()
                });
              }
            }
          }
        }
        
        return insertedBill;
      });
      
      const verifiedRole = role ? (role.charAt(0).toUpperCase() + role.slice(1).toLowerCase()) : 'Doctor';
      await logActivity(createdBy || null, verifiedRole, \`Created Invoice \${newBill.billNumber} for patient \${patientName}, amount: ₹\${totalAmount}\`, req);
      
      return res.json(newBill);
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });\n\n  `;

const putCode = code.substring(putBillingStart, delBillingStart);

const customPut = `app.put("/api/billing/:id", authenticateToken, async (req, res) => {
    try {
      const { id } = req.params;
      const billId = parseInt(id, 10);
      const { patientName, mobileNumber, age, gender, doctorName, totalAmount, discount, amountPaid, balanceAmount, cashAmount, upiAmount, paymentMethod, items, performerId, performerRole, createdAt } = req.body;
      
      const updatedBillResult = await db.transaction(async (tx) => {
        // 1. Restore medicine stocks from existing items
        const oldItems = await tx.select().from(billingItems).where(eq(billingItems.billId, billId));
        for (const item of oldItems) {
          const [med] = await tx.select().from(medicines).where(eq(medicines.id, item.medicineId));
          if (med) {
            const restoredStock = med.stockQuantity + item.quantity;
            await tx.update(medicines).set({ stockQuantity: restoredStock }).where(eq(medicines.id, item.medicineId));
          }
        }

        // 2. Delete existing items
        await tx.delete(billingItems).where(eq(billingItems.billId, billId));

        const updateData = {
          patientName,
          mobileNumber,
          age,
          gender,
          doctorName,
          totalAmount: String(totalAmount),
          discount: String(discount || 0),
          amountPaid: String(amountPaid || 0),
          balanceAmount: String(balanceAmount || 0),
          cashAmount: String(cashAmount || 0),
          upiAmount: String(upiAmount || 0),
          paymentMethod: paymentMethod === 'UPI' ? 'UPI' : (paymentMethod === 'Mixed' ? 'Mixed' : 'Cash'),
        };
        
        if (createdAt) {
           const d = new Date(createdAt);
           const now = new Date();
           d.setHours(now.getHours(), now.getMinutes(), now.getSeconds());
           updateData.createdAt = d;
        }

        // 3. Update primary bill fields
        const [updatedBill] = await tx.update(bills).set(updateData).where(eq(bills.id, billId)).returning();

        // 4. Save new items and reduce stocks
        if (items && Array.isArray(items)) {
          for (const item of items) {
            const medId = parseInt(item.medicineId, 10);
            await tx.insert(billingItems).values({
              billId: updatedBill.id,
              medicineId: medId,
              medicineName: item.medicineName,
              quantity: item.quantity,
              unitPrice: String(item.unitPrice),
              amount: String(item.amount)
            });
            
            const [med] = await tx.select().from(medicines).where(eq(medicines.id, medId));
            if (med) {
              const newStock = Math.max(0, med.stockQuantity - item.quantity);
              await tx.update(medicines).set({ stockQuantity: newStock }).where(eq(medicines.id, medId));
              
              if (newStock < 10 && !isFeeItemData(med.medicineName || '', med.medicineType || '')) {
                await tx.insert(notifications).values({
                  title: 'Low Stock Alert',
                  message: \`Medicine "\${med.medicineName}" has run low on stock (\${newStock} units left) after Invoice \${updatedBill.billNumber}.\`,
                  type: 'low_stock',
                  createdAt: new Date()
                });
              }
            }
          }
        }
        return updatedBill;
      });

      const verifiedRole = performerRole ? (performerRole.charAt(0).toUpperCase() + performerRole.slice(1).toLowerCase()) : 'Doctor';
      await logActivity(performerId || null, verifiedRole, \`Updated Invoice \${updatedBillResult.billNumber} for patient \${patientName}\`, req);

      return res.json(updatedBillResult);
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });\n\n  `;

code = code.replace(postCode, customPost);
code = code.replace(putCode, customPut);

fs.writeFileSync('server.ts', code);
