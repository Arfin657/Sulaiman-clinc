import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import bcrypt from "bcryptjs";
import { db } from "./src/db/index.ts";
import { 
  users, 
  medicines, 
  bills, 
  billingItems, 
  attendance, 
  activityLogs, 
  reports, 
  settings 
} from "./src/db/schema.ts";
import { eq, desc, and } from "drizzle-orm";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Helper to log user activities
  async function logActivity(userId: number | null, role: 'Admin' | 'Doctor' | 'Nurse' | null, activity: string, req: express.Request) {
    try {
      await db.insert(activityLogs).values({
        userId,
        role,
        activity,
        ipAddress: (req.headers["x-forwarded-for"] as string) || req.ip || "127.0.0.1",
        deviceInfo: req.headers["user-agent"] || "Web Browser"
      });
    } catch (e) {
      console.error("Failed to log activity:", e);
    }
  }

  // --- Auth & Profile ---
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { userId, password, portal, selectedRole } = req.body;
      const normalizedPortal = portal || "staff"; 

      const [user] = await db.select().from(users).where(eq(users.userId, userId));
      
      if (!user) {
        await logActivity(null, null, `Failed Login Attempt (User not found: ${userId})`, req);
        const errorMsg = normalizedPortal === "admin" ? "Invalid Admin User ID or Password" : "Invalid User ID or Password";
        return res.status(401).json({ error: errorMsg });
      }

      const isValid = await bcrypt.compare(password, user.passwordHash);
      if (!isValid) {
        await logActivity(user.id, user.role, `Failed Login Attempt (Incorrect Password: ${userId})`, req);
        const errorMsg = normalizedPortal === "admin" ? "Invalid Admin User ID or Password" : "Invalid User ID or Password";
        return res.status(401).json({ error: errorMsg });
      }

      // Check portal permissions
      if (normalizedPortal === "admin" && user.role !== "Admin") {
        await logActivity(user.id, user.role, `Failed Login Attempt (Unauthorized Admin Access: ${userId})`, req);
        return res.status(401).json({ error: "Invalid Admin User ID or Password" });
      }

      if (normalizedPortal === "staff" && user.role === "Admin") {
        await logActivity(user.id, user.role, `Failed Login Attempt (Admin on Staff Portal: ${userId})`, req);
        return res.status(401).json({ error: "Invalid User ID or Password" });
      }

      // Check chosen role in Staff Portal
      if (normalizedPortal === "staff" && selectedRole) {
        const selRoleCap = selectedRole.charAt(0).toUpperCase() + selectedRole.slice(1).toLowerCase();
        if (user.role !== selRoleCap) {
          await logActivity(user.id, user.role, `Failed Login Attempt (Role Mismatch on login: ${userId})`, req);
          return res.status(401).json({ error: "Invalid User ID or Password for the selected role." });
        }
      }

      // Successful Login
      // Update lastLogin timestamp in database
      await db.update(users).set({ lastLogin: new Date() }).where(eq(users.id, user.id));

      await logActivity(user.id, user.role, "Login Success", req);
      
      return res.json({ 
        user: {
          id: user.id,
          userId: user.userId,
          role: user.role.toLowerCase(), // frontend expectation: 'admin' | 'doctor' | 'nurse'
          fullName: user.fullName,
          age: user.age,
          mobileNumber: user.mobileNumber,
          email: user.email,
          profilePhoto: user.profilePhoto
        }
      });
    } catch (e) {
      console.error("Login error:", e);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  app.post("/api/auth/logout", async (req, res) => {
    try {
      const { id, role } = req.body;
      const verifiedDbRole = role ? (role.charAt(0).toUpperCase() + role.slice(1).toLowerCase()) as 'Admin' | 'Doctor' | 'Nurse' : null;
      await logActivity(id || null, verifiedDbRole, "Logout", req);
      return res.json({ status: "logged_out" });
    } catch (e) {
      console.error("Logout error:", e);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  app.post("/api/auth/reset-password", async (req, res) => {
    try {
      const { userId, newPassword } = req.body;
      const [user] = await db.select().from(users).where(eq(users.userId, userId));
      
      if (!user) {
        return res.status(404).json({ error: "User ID not found in database." });
      }

      const hash = await bcrypt.hash(newPassword, 10);
      await db.update(users).set({ passwordHash: hash }).where(eq(users.id, user.id));

      await logActivity(user.id, user.role, "Password Changed Successfully", req);

      return res.json({ message: "Password Changed Successfully" });
    } catch (e) {
      console.error("Reset error:", e);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  app.post("/api/auth/change-password", async (req, res) => {
    try {
      const { id, currentPassword, newPassword } = req.body;
      const [user] = await db.select().from(users).where(eq(users.id, id));
      if (!user) {
        return res.status(404).json({ error: "User not found." });
      }

      const isValid = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!isValid) {
        return res.status(400).json({ error: "Current Password is Incorrect" });
      }

      const hash = await bcrypt.hash(newPassword, 10);
      await db.update(users).set({ passwordHash: hash, updatedAt: new Date() }).where(eq(users.id, id));

      await logActivity(id, user.role, "Password Synchronized & Updated", req);

      return res.json({ message: "Password Updated Successfully" });
    } catch (e) {
      console.error("Change password error:", e);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  app.put("/api/auth/profile", async (req, res) => {
    try {
      const { id, fullName, age, mobileNumber, email, profilePhoto } = req.body;
      const [user] = await db.select().from(users).where(eq(users.id, id));
      if (!user) {
        return res.status(404).json({ error: "User profile not found." });
      }

      const updateFields: Partial<typeof users.$inferInsert> = {
        fullName,
        age: age ? parseInt(age, 10) : null,
        mobileNumber,
        email,
        profilePhoto,
        updatedAt: new Date()
      };

      await db.update(users).set(updateFields).where(eq(users.id, id));

      // Synchronize database Settings table
      await db.insert(settings).values({
        userId: id,
        theme: 'navy',
        mobileNumber,
        profilePhoto
      }).onConflictDoUpdate({
        target: settings.userId,
        set: { mobileNumber, profilePhoto, updatedAt: new Date() }
      });

      await logActivity(id, user.role, `Profile Synced: Name to '${fullName}'`, req);

      // Return the updated user info for real-time frontend synchronization
      const [updatedUser] = await db.select().from(users).where(eq(users.id, id));

      return res.json({ 
        message: "Profile Updated Successfully",
        user: {
          id: updatedUser.id,
          userId: updatedUser.userId,
          role: updatedUser.role.toLowerCase(),
          fullName: updatedUser.fullName,
          age: updatedUser.age,
          mobileNumber: updatedUser.mobileNumber,
          email: updatedUser.email,
          profilePhoto: updatedUser.profilePhoto
        }
      });
    } catch (e) {
      console.error("Profile update error:", e);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  // --- Medicines API ---
  app.get("/api/medicines", async (req, res) => {
    try {
      const list = await db.select().from(medicines).orderBy(medicines.medicineName);
      return res.json(list);
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  app.post("/api/medicines", async (req, res) => {
    try {
      const { name, expiry, price, stock, createdBy } = req.body;
      const [newMed] = await db.insert(medicines).values({
        medicineName: name,
        expiryDate: new Date(expiry),
        mrpPrice: String(price),
        stockQuantity: parseInt(stock, 10) || 0,
        createdBy: createdBy || null
      }).returning();

      return res.json(newMed);
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  app.put("/api/medicines/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const { name, expiry, price, stock } = req.body;
      const [updated] = await db.update(medicines).set({
        medicineName: name,
        expiryDate: new Date(expiry),
        mrpPrice: String(price),
        stockQuantity: parseInt(stock, 10) || 0,
        updatedAt: new Date()
      }).where(eq(medicines.id, parseInt(id, 10))).returning();

      return res.json(updated);
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  app.delete("/api/medicines/:id", async (req, res) => {
    try {
      const { id } = req.params;
      await db.delete(medicines).where(eq(medicines.id, parseInt(id, 10)));
      return res.json({ success: true });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  // --- Billing API ---
  app.get("/api/billing", async (req, res) => {
    try {
      const list = await db.select().from(bills).orderBy(desc(bills.createdAt));
      const itemsList = await db.select().from(billingItems);
      
      const enriched = list.map(b => ({
        ...b,
        items: itemsList
          .filter(item => item.billId === b.id)
          .map(item => ({
            ...item,
            quantity: item.quantity,
            unitPrice: parseFloat(item.unitPrice),
            amount: parseFloat(item.amount)
          }))
      }));

      return res.json(enriched);
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  app.post("/api/billing", async (req, res) => {
    try {
      const { patientName, mobileNumber, doctorName, totalAmount, discount, paymentMethod, items, createdBy, role } = req.body;
      const billNo = "BL-" + Math.floor(1000 + Math.random() * 9000);

      const [newBill] = await db.insert(bills).values({
        billNumber: billNo,
        patientName,
        mobileNumber,
        doctorName,
        totalAmount: String(totalAmount),
        discount: String(discount || 0),
        paymentMethod: paymentMethod === 'UPI' ? 'UPI' : 'Cash',
        createdBy: createdBy || null
      }).returning();

      if (items && Array.isArray(items)) {
        for (const item of items) {
          const medId = parseInt(item.medicineId, 10);
          await db.insert(billingItems).values({
            billId: newBill.id,
            medicineId: medId,
            medicineName: item.medicineName,
            quantity: item.quantity,
            unitPrice: String(item.unitPrice),
            amount: String(item.amount)
          });

          // update medicine stocks
          const [med] = await db.select().from(medicines).where(eq(medicines.id, medId));
          if (med) {
            const newStock = Math.max(0, med.stockQuantity - item.quantity);
            await db.update(medicines).set({ stockQuantity: newStock }).where(eq(medicines.id, medId));
          }
        }
      }

      const verifiedRole = role ? (role.charAt(0).toUpperCase() + role.slice(1).toLowerCase()) as 'Admin' | 'Doctor' | 'Nurse' : 'Doctor';
      await logActivity(createdBy || null, verifiedRole, `Created Invoice ${billNo} for patient ${patientName}, amount: ₹${totalAmount}`, req);

      return res.json(newBill);
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  app.put("/api/billing/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const billId = parseInt(id, 10);
      const { patientName, mobileNumber, doctorName, totalAmount, discount, paymentMethod, items, performerId, performerRole } = req.body;

      // 1. Restore medicine stocks from existing items
      const oldItems = await db.select().from(billingItems).where(eq(billingItems.billId, billId));
      for (const item of oldItems) {
        const [med] = await db.select().from(medicines).where(eq(medicines.id, item.medicineId));
        if (med) {
          const restoredStock = med.stockQuantity + item.quantity;
          await db.update(medicines).set({ stockQuantity: restoredStock }).where(eq(medicines.id, item.medicineId));
        }
      }

      // 2. Delete existing items
      await db.delete(billingItems).where(eq(billingItems.billId, billId));

      // 3. Update primary bill fields
      const [updatedBill] = await db.update(bills).set({
        patientName,
        mobileNumber,
        doctorName,
        totalAmount: String(totalAmount),
        discount: String(discount || 0),
        paymentMethod: paymentMethod === 'UPI' ? 'UPI' : 'Cash',
      }).where(eq(bills.id, billId)).returning();

      // 4. Save new items and reduce stocks
      if (items && Array.isArray(items)) {
        for (const item of items) {
          const medId = parseInt(item.medicineId, 10);
          await db.insert(billingItems).values({
            billId,
            medicineId: medId,
            medicineName: item.medicineName,
            quantity: item.quantity,
            unitPrice: String(item.unitPrice),
            amount: String(item.amount)
          });

          const [med] = await db.select().from(medicines).where(eq(medicines.id, medId));
          if (med) {
            const newStock = Math.max(0, med.stockQuantity - item.quantity);
            await db.update(medicines).set({ stockQuantity: newStock }).where(eq(medicines.id, medId));
          }
        }
      }

      const verifiedRole = performerRole ? (performerRole.charAt(0).toUpperCase() + performerRole.slice(1).toLowerCase()) as 'Admin' | 'Doctor' | 'Nurse' : null;
      await logActivity(performerId || null, verifiedRole, `Edited InvoiceProps ${updatedBill.billNumber} for ${patientName}`, req);

      return res.json(updatedBill);
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  app.delete("/api/billing/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const billId = parseInt(id, 10);
      const performerId = req.query.performerId ? parseInt(req.query.performerId as string, 10) : null;
      const performerRole = req.query.performerRole as string | undefined;

      const [bill] = await db.select().from(bills).where(eq(bills.id, billId));
      if (!bill) {
        return res.status(404).json({ error: "Bill not found" });
      }

      // 1. Restore medicine stock counts
      const oldItems = await db.select().from(billingItems).where(eq(billingItems.billId, billId));
      for (const item of oldItems) {
        const [med] = await db.select().from(medicines).where(eq(medicines.id, item.medicineId));
        if (med) {
          const restoredStock = med.stockQuantity + item.quantity;
          await db.update(medicines).set({ stockQuantity: restoredStock }).where(eq(medicines.id, item.medicineId));
        }
      }

      // 2. Cascade delete billing items & bill details
      await db.delete(billingItems).where(eq(billingItems.billId, billId));
      await db.delete(bills).where(eq(bills.id, billId));

      const verifiedRole = performerRole ? (performerRole.charAt(0).toUpperCase() + performerRole.slice(1).toLowerCase()) as 'Admin' | 'Doctor' | 'Nurse' : null;
      await logActivity(performerId, verifiedRole, `Deleted Invoice ${bill.billNumber} for ${bill.patientName}. Items restored to inventory stock`, req);

      return res.json({ success: true });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  // --- Nurses / Users List API ---
  app.get("/api/users", async (req, res) => {
    try {
      const list = await db.select().from(users).orderBy(users.userId);
      // Strip passwords hash before returning
      const cleaned = list.map(({ passwordHash, ...user }) => user);
      return res.json(cleaned);
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  app.post("/api/users", async (req, res) => {
    try {
      const { userId, role, fullName, age, mobileNumber, password } = req.body;
      const hash = await bcrypt.hash(password || "Sulaiman007", 10);
      const capRole = (role.charAt(0).toUpperCase() + role.slice(1).toLowerCase()) as 'Admin' | 'Doctor' | 'Nurse';

      const [newUser] = await db.insert(users).values({
        userId,
        role: capRole,
        fullName,
        age: parseInt(age, 10) || null,
        mobileNumber,
        passwordHash: hash
      }).returning();

      return res.json(newUser);
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  // --- Attendance API ---
  app.get("/api/attendance", async (req, res) => {
    try {
      const list = await db.select().from(attendance).orderBy(desc(attendance.attendanceDate));
      return res.json(list);
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  app.post("/api/attendance", async (req, res) => {
    try {
      const { userId, status } = req.body;
      const [newAtt] = await db.insert(attendance).values({
        userId,
        attendanceDate: new Date(),
        loginTime: new Date(),
        status: status === 'Present' ? 'Present' : 'Absent'
      }).returning();
      return res.json(newAtt);
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  // --- Reports API ---
  app.get("/api/reports", async (req, res) => {
    try {
      const list = await db.select().from(reports).orderBy(desc(reports.generatedDate));
      return res.json(list);
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  app.post("/api/reports", async (req, res) => {
    try {
      const { reportType, userId, filePath } = req.body;
      const [newRep] = await db.insert(reports).values({
        reportType: reportType || 'Daily',
        generatedBy: userId,
        filePath: filePath || '/exports/report.xlxs'
      }).returning();
      return res.json(newRep);
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  // --- Settings API ---
  app.get("/api/settings/:userId", async (req, res) => {
    try {
      const [sett] = await db.select().from(settings).where(eq(settings.userId, parseInt(req.params.userId, 10)));
      return res.json(sett || { theme: "navy" });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  // --- Logs API ---
  app.get("/api/activity-logs", async (req, res) => {
    try {
      const list = await db.select().from(activityLogs).orderBy(desc(activityLogs.createdAt));
      return res.json(list);
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  // Standard static delivery and Vite bundling
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
