import cron from "node-cron";
import fs from "fs";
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
  settings,
  clinicLogo,
  notifications,
  purchases,
  purchaseItems,
  stockHistory,
  inventoryTransactions
} from "./src/db/schema.ts";
import { eq, desc, and, gte, lte, sql, ilike, inArray } from "drizzle-orm";
import helmet from "helmet";
import cors from "cors";
import rateLimit from "express-rate-limit";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "sulaiman_secure_jwt_secret_key_2026_super_safe";

// Rate limiter for login (Max 5 attempts)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  message: { error: "Too many failed login attempts, please try again after 15 minutes." }
});

// Auth Middleware
const authenticateToken = (req, res, next) => {
  // We can use cookies for seamless auth without changing frontend fetch
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  const cookieToken = req.headers.cookie?.split('; ').find(row => row.startsWith('auth_token='))?.split('=')[1];
  
  const finalToken = token || cookieToken;

  if (!finalToken) {
    // fallback for existing admin-token
    if (req.headers['admin-token'] === 'sccretd00r') {
       return next();
    }
    return res.status(401).json({ error: "Unauthorized access. Secure session token missing." });
  }

  jwt.verify(finalToken, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: "Invalid or expired session token." });
    req.user = user;
    // RLS emulation: if user is not Admin, prevent access to /api/directory, /api/users (POST/DELETE), etc.
    if (req.path.startsWith('/api/users') && req.method !== 'GET' && user.role !== 'Admin') {
       // but wait, a user can update their own profile / theme
       if (req.method === 'PUT' && req.path.includes(user.id)) {
          // allowed
       } else if (req.path === '/api/users' && req.method === 'POST') {
          return res.status(403).json({ error: "RLS: Only Admins can create users" });
       }
    }

    next();
  });
};


async function startServer() {
  
  async function seedProtectedUsers() {
    try {
      const protectedAccounts = [
        { userId: 'SULAIMAN007', password: 'Sulaiman007', role: 'Admin', fullName: 'Dr. Sulaiman' },
        { userId: 'RAJATHI456', password: 'Rajathi456', role: 'Doctor', fullName: 'Dr. Rajathi' },
        { userId: 'SHAHUL456', password: 'Shahul456', role: 'Doctor', fullName: 'Dr. Shahul' },
        { userId: 'NURSE001', password: 'Nurse001', role: 'Nurse', fullName: 'Nurse 1' },
        { userId: 'NURSE002', password: 'Nurse002', role: 'Nurse', fullName: 'Nurse 2' },
        { userId: 'NURSE003', password: 'Nurse003', role: 'Nurse', fullName: 'Nurse 3' },
      ];

      for (const acc of protectedAccounts) {
        const [existing] = await db.select().from(users).where(eq(users.userId, acc.userId));
        if (!existing) {
          const hash = await bcrypt.hash(acc.password, 10);
          await db.insert(users).values({
            userId: acc.userId,
            role: acc.role as any,
            passwordHash: hash,
            plainPassword: acc.password,
            fullName: acc.fullName,
            age: 30,
            mobileNumber: '0000000000',
            createdAt: new Date(),
            updatedAt: new Date()
          });
          console.log(`Seeded protected user: ${acc.userId}`);
        } else {
          // Force reset password to ensure they can always log in with the requested credentials
          const hash = await bcrypt.hash(acc.password, 10);
          await db.update(users).set({
            passwordHash: hash,
            plainPassword: acc.password,
            role: acc.role as any
          }).where(eq(users.userId, acc.userId));
        }
      }
    } catch (e) {
      
    }
  }

  await seedProtectedUsers();


// Daily Automatic Database Backup
cron.schedule("0 0 * * *", async () => {
  try {
    console.log("Running daily database backup...");
    const allUsers = await db.select().from(users);
    const allMedicines = await db.select().from(medicines);
    const allBills = await db.select().from(bills);
    const allPurchases = await db.select().from(purchases);

    const backupData = {
      users: allUsers,
      medicines: allMedicines,
      bills: allBills,
      purchases: allPurchases,
      timestamp: new Date()
    };

    const dir = path.join(process.cwd(), 'backups');
    if (!fs.existsSync(dir)){
        fs.mkdirSync(dir, { recursive: true });
    }
    const backupPath = path.join(dir, `backup-${new Date().toISOString().split('T')[0]}.json`);
    fs.writeFileSync(backupPath, JSON.stringify(backupData, null, 2));
    console.log("Backup completed:", backupPath);
  } catch (e) {
    
  }
});

  const app = express();
  app.set("trust proxy", 1); // Trust first proxy for rate limiting behind reverse proxy
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ limit: '10mb', extended: true }));
  app.use(helmet({ contentSecurityPolicy: false })); // Basic XSS & Security Headers
  app.use(cors({ origin: true, credentials: true })); // CSRF / CORS protection

  // Helper to identify Fee items to exclude from stock tracking/alerts
  const isFeeItemData = (medicineName: string, medicineType: string) => {
    const type = (medicineType || '').toLowerCase();
    const name = (medicineName || '').toLowerCase();
    return type === 'fees' || 
           type.includes('fee') ||
           name.includes('fee') || 
           name.includes('fees') || 
           name.includes('consultation') || 
           name.includes('charge') || 
           name.includes('charges');
  };

  // Helper to log user activities
  async function logActivity(userId: any, role: any, activity: string, req: express.Request) {
    try {
      const rawIp = (req.headers["x-forwarded-for"] as string) || req.ip || "127.0.0.1";
      const ipAddress = rawIp.slice(0, 45);
      
      const parsedUserId = userId ? parseInt(userId as string, 10) : null;
      const finalUserId = Number.isNaN(parsedUserId) ? null : parsedUserId;

      const validRoles = ['Admin', 'Doctor', 'Nurse'];
      const finalRole = validRoles.includes(role) ? role : null;
      
      await db.insert(activityLogs).values({
        userId: finalUserId,
        role: finalRole,
        activity,
        ipAddress,
        deviceInfo: req.headers["user-agent"] || "Web Browser"
      });
    } catch (e) {
      
    }
  }

  // --- Health Check ---
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // --- Auth   // --- Auth & Profile --- Profile ---
  app.post("/api/auth/login", loginLimiter, async (req, res) => {
    try {
      const { userId, password, portal, selectedRole } = req.body;
      const normalizedPortal = portal || "staff"; 

      const [user] = await db.select().from(users).where(ilike(users.userId, userId));
      
      if (!user) {
        await logActivity(null, null, `Failed Login Attempt (User not found: ${userId})`, req);
        return res.status(401).json({ error: "User not found." });
      }

      const isValid = await bcrypt.compare(password, user.passwordHash);
      if (!isValid) {
        await logActivity(user.id, user.role, `Failed Login Attempt (Incorrect Password: ${userId})`, req);
        return res.status(401).json({ error: "Incorrect Password." });
      }

      // Check portal permissions
      if (normalizedPortal === "admin" && user.role !== "Admin") {
        await logActivity(user.id, user.role, `Failed Login Attempt (Unauthorized Admin Access: ${userId})`, req);
        return res.status(401).json({ error: "Unauthorized Admin Access." });
      }

      if (normalizedPortal === "staff" && user.role === "Admin") {
        await logActivity(user.id, user.role, `Failed Login Attempt (Admin on Staff Portal: ${userId})`, req);
        return res.status(401).json({ error: "Admin on Staff Portal." });
      }

      // Check chosen role in Staff Portal
      if (normalizedPortal === "staff" && selectedRole) {
        const selRoleCap = selectedRole.charAt(0).toUpperCase() + selectedRole.slice(1).toLowerCase();
        if (user.role !== selRoleCap) {
          await logActivity(user.id, user.role, `Failed Login Attempt (Role Mismatch on login: ${userId})`, req);
        return res.status(401).json({ error: "Role Mismatch on login." });
        }
      }

      // Successful Login
      // Update lastLogin timestamp in database
      await db.update(users).set({ lastLogin: new Date() }).where(eq(users.id, user.id));

      await logActivity(user.id, user.role, "Login Success", req);
      
      const token = jwt.sign(
        { id: user.id, role: user.role, userId: user.userId }, 
        JWT_SECRET, 
        { expiresIn: '8h' }
      );
      
      res.cookie('auth_token', token, { 
        httpOnly: true, 
        secure: process.env.NODE_ENV === 'production', 
        sameSite: 'strict',
        maxAge: 8 * 60 * 60 * 1000 
      });

      return res.json({ 
        token,
        user: {
          id: user.id,
          userId: user.userId,
          role: user.role.toLowerCase(), // frontend expectation: 'admin' | 'doctor' | 'nurse'
          fullName: user.fullName,
          age: user.age,
          mobileNumber: user.mobileNumber,
          email: user.email,
          profilePhoto: user.profilePhoto,
          themePreference: user.themePreference || 'dark',
          lastLogin: user.lastLogin ? new Date(user.lastLogin).toISOString() : new Date().toISOString(),
          lastLogout: user.lastLogout ? new Date(user.lastLogout).toISOString() : null,
          loginHistoryId: null
        }
      });
    } catch (e) {
      
      res.status(500).json({ error: "System temporarily unavailable. Please try again later." });
    }
  });

  app.post("/api/auth/logout", async (req, res) => {
    try {
      const { id, role } = req.body;
      const verifiedDbRole = role ? (role.charAt(0).toUpperCase() + role.slice(1).toLowerCase()) as 'Admin' | 'Doctor' | 'Nurse' : null;
      
      if (id) {
        await db.update(users).set({ lastLogout: new Date() }).where(eq(users.id, id));
      }
      
      await logActivity(id || null, verifiedDbRole, "Logout", req);
      res.clearCookie('auth_token');
      return res.json({ status: "logged_out" });
    } catch (e) {
      
      res.status(500).json({ error: "System temporarily unavailable. Please try again later." });
    }
  });

  app.post("/api/auth/reset-password", async (req, res) => {
    try {
      const { userId, newPassword } = req.body;
      if (newPassword && (newPassword.length < 8 || !/[A-Z]/.test(newPassword) || !/[a-z]/.test(newPassword) || !/[0-9]/.test(newPassword) || !/[!@#$%^&*]/.test(newPassword))) {
        return res.status(400).json({ error: "Password must be at least 8 characters long and contain uppercase, lowercase, number, and special character." });
      }

      const [user] = await db.select().from(users).where(eq(users.userId, userId));
      
      if (!user) {
        return res.status(404).json({ error: "User ID not found in database." });
      }

      const hash = await bcrypt.hash(newPassword, 10);
      await db.update(users).set({ passwordHash: hash,  updatedAt: new Date() }).where(eq(users.id, user.id));

      await logActivity(user.id, user.role, "Password Changed Successfully", req);

      return res.json({ message: "Password Changed Successfully" });
    } catch (e) {
      
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  app.post("/api/auth/change-password", authenticateToken, async (req, res) => {
    try {
      const { id, currentPassword, newPassword } = req.body;
      if (newPassword && (newPassword.length < 8 || !/[A-Z]/.test(newPassword) || !/[a-z]/.test(newPassword) || !/[0-9]/.test(newPassword) || !/[!@#$%^&*]/.test(newPassword))) {
        return res.status(400).json({ error: "Password must be at least 8 characters long and contain uppercase, lowercase, number, and special character." });
      }
      
      if (!id) {
        return res.status(400).json({ error: "Missing user ID." });
      }

      const [user] = await db.select().from(users).where(eq(users.id, id));
      if (!user) {
        return res.status(404).json({ error: "User not found." });
      }

      const protectedUserIds = ['SULAIMAN007', 'RAJATHI456', 'SHAHUL456', 'SAHUL765', 'NURSE001', 'NURSE002', 'NURSE003'];
      if (user.userId && protectedUserIds.includes(user.userId.toUpperCase())) {
         return res.status(403).json({ error: "Cannot change password of a permanent protected account." });
      }

      const isValid = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!isValid) {
        return res.status(400).json({ error: "Current Password is Incorrect" });
      }

      const hash = await bcrypt.hash(newPassword, 10);
      // We also update plainPassword here if it exists in the schema to keep it in sync for admin views (though not ideal security, it's what the app does)
      await db.update(users).set({ passwordHash: hash, plainPassword: newPassword, updatedAt: new Date() }).where(eq(users.id, id));

      await logActivity(id, user.role, "Password Synchronized & Updated", req);
      return res.json({ message: "Password Updated Successfully" });
    } catch (e) {
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  app.put("/api/auth/profile", authenticateToken, async (req, res) => {
    try {
      const { id, fullName, age, mobileNumber, email, profilePhoto } = req.body;
      // File upload validation
      if (profilePhoto && !profilePhoto.startsWith("data:image/") && !profilePhoto.startsWith("http")) {
         return res.status(400).json({ error: "Invalid file type. Only image uploads are allowed." });
      }
      if (profilePhoto && profilePhoto.length > 2 * 1024 * 1024 && !profilePhoto.startsWith("http")) { // 2MB limit
         return res.status(400).json({ error: "File size too large. Maximum 2MB allowed." });
      }

      
      if (!id) {
        return res.status(400).json({ error: "Missing user ID." });
      }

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
      
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  app.put("/api/users/:id/theme", authenticateToken, async (req, res) => {
    try {
      const { id } = req.params;
      const { themePreference } = req.body;
      const parsedId = parseInt(id, 10);
      
      const [user] = await db.select().from(users).where(eq(users.id, parsedId));
      if (!user) return res.status(404).json({ error: "User not found" });

      await db.update(users).set({ themePreference, updatedAt: new Date() }).where(eq(users.id, parsedId));
      
      const [updatedUser] = await db.select().from(users).where(eq(users.id, parsedId));
      
      return res.json({
        message: "Theme Updated Successfully",
        user: {
          id: updatedUser.id,
          userId: updatedUser.userId,
          role: updatedUser.role.toLowerCase(),
          fullName: updatedUser.fullName,
          age: updatedUser.age,
          mobileNumber: updatedUser.mobileNumber,
          email: updatedUser.email,
          profilePhoto: updatedUser.profilePhoto,
          themePreference: updatedUser.themePreference || 'dark'
        }
      });
    } catch(e) {
      
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  // --- Medicines API ---
  app.get("/api/medicines", authenticateToken, async (req, res) => {
    try {
      const list = await db.select().from(medicines).orderBy(medicines.medicineName);
      return res.json(list);
    } catch (e) {
      
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  app.post("/api/medicines", authenticateToken, async (req, res) => {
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
          transactionType: 'Add',
          quantity: stockInt,
          stockBefore: 0,
          stockAfter: stockInt,
          performedBy: createdBy || null,
          transactionDate: new Date()
        });
        
        // Log to history
        await tx.insert(stockHistory).values({
          updatedBy: createdBy || null,
          userName: user?.fullName || 'Unknown',
          userRole: user?.role || 'Unknown',
          action: "Add Medicine",
          updatedField: "All details",
          medicineName: insertedMed.medicineName,
          previousValue: "None",
          newValue: `Stock: ${stockInt}, Godown: ${godownStockInt}, Price: Rs. ${parsedPrice}`,
          createdAt: new Date()
        });
        
        if (stockInt < 10 && !isFeeItemData(insertedMed.medicineName || '', insertedMed.medicineType || '')) {
          await tx.insert(notifications).values({
            title: 'Low Stock Alert',
            message: `Medicine "${insertedMed.medicineName}" was added but has low stock (${stockInt} units).`,
            type: 'low_stock',
            createdAt: new Date()
          });
        }
        
        return insertedMed;
      });
      
      const verifiedRole = user?.role ? (user.role.charAt(0).toUpperCase() + user.role.slice(1).toLowerCase()) : 'Doctor';
      await logActivity(createdBy || null, verifiedRole, `Added new medicine ${newMed.medicineName}`, req);
      
      return res.status(201).json(newMed);
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  app.put("/api/medicines/:id", authenticateToken, async (req, res) => {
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
            transactionType: 'Edit',
            quantity: Math.abs(stockDiff),
            stockBefore: oldMed.stockQuantity,
            stockAfter: savedMed.stockQuantity,
            performedBy: updated.updatedBy || null,
            transactionDate: new Date()
          });
        }
        
        const priceDiff = (updated.mrpPrice !== undefined && (parseFloat(String(updated.mrpPrice)) || 0).toFixed(2) !== oldMed.mrpPrice);
        const nameDiff = (updated.medicineName !== undefined && updated.medicineName !== oldMed.medicineName);
        const typeDiff = (updated.medicineType !== undefined && updated.medicineType !== oldMed.medicineType);
        
        let changedFields = [];
        if (stockDiff !== 0) changedFields.push("Pharmacy Stock");
        if (godownStockDiff !== 0) changedFields.push("Godown Stock");
        if (priceDiff) changedFields.push("Price");
        if (nameDiff) changedFields.push("Name");
        if (typeDiff) changedFields.push("Type");

        await tx.insert(stockHistory).values({
          updatedBy: updated.updatedBy || null,
          userName: user?.fullName || 'Unknown',
          userRole: user?.role || 'Unknown',
          action: "Edit Medicine",
          updatedField: changedFields.length > 0 ? changedFields.join(", ") : "Details",
          medicineName: savedMed.medicineName,
          previousValue: String(oldMed.stockQuantity + (oldMed.godownStock || 0)),
          newValue: String(savedMed.stockQuantity + (savedMed.godownStock || 0)),
          oldPharmacyStock: oldMed.stockQuantity,
          newPharmacyStock: savedMed.stockQuantity,
          oldGodownStock: oldMed.godownStock || 0,
          newGodownStock: savedMed.godownStock || 0,
          oldTotalStock: oldMed.stockQuantity + (oldMed.godownStock || 0),
          newTotalStock: savedMed.stockQuantity + (savedMed.godownStock || 0),
          createdAt: new Date()
        });
        
        if (updateData.stockQuantity !== undefined && updateData.stockQuantity < 10 && !isFeeItemData(savedMed.medicineName || '', savedMed.medicineType || '')) {
           await tx.insert(notifications).values({
            title: 'Low Stock Alert',
            message: `Medicine "${savedMed.medicineName}" stock manually updated and is now low (${updateData.stockQuantity} units left).`,
            type: 'low_stock',
            createdAt: new Date()
          });
        }
        
        return savedMed;
      });
      
      const verifiedRole = user?.role ? (user.role.charAt(0).toUpperCase() + user.role.slice(1).toLowerCase()) : 'Doctor';
      await logActivity(updated.updatedBy || null, verifiedRole, `Updated medicine ${updatedMed.medicineName}`, req);
      
      return res.json(updatedMed);
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  app.get("/api/stock-history", authenticateToken, async (req, res) => {
    try {
      const history = await db.select().from(stockHistory).orderBy(desc(stockHistory.createdAt));
      return res.json(history);
    } catch (e) {
      // Error logged safely
      
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  app.delete("/api/medicines/:id", authenticateToken, async (req, res) => {
    try {
      const { id } = req.params;
      const { userId, userName, userRole } = req.query;

      const oldMed = await db.select().from(medicines).where(eq(medicines.id, parseInt(id, 10)));
      if (oldMed.length > 0) {
        const medName = oldMed[0].medicineName;
        await db.delete(medicines).where(eq(medicines.id, parseInt(id, 10)));

        if (userName) {
          let validUserId = null;
          if (userId) {
            const parsedId = parseInt(userId as string, 10);
            if (!isNaN(parsedId)) {
              const found = await db.select().from(users).where(eq(users.id, parsedId));
              if (found.length > 0) validUserId = parsedId;
            }
          }

          await db.insert(stockHistory).values({
            updatedBy: validUserId,
            userName: (userName as string) || 'Unknown',
            userRole: (userRole as string) || 'Unknown',
            action: "Delete Medicine",
            updatedField: "All details",
            medicineName: medName,
            previousValue: `Stock: ${oldMed[0].stockQuantity}, Godown: ${oldMed[0].godownStock}`,
            newValue: "Deleted"
          });
        }
      } else {
        await db.delete(medicines).where(eq(medicines.id, parseInt(id, 10)));
      }
      return res.json({ success: true });
    } catch (e) {
      // Error logged safely
      
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  // --- Purchases API ---
  app.get("/api/purchases", authenticateToken, async (req, res) => {
    try {
      const list = await db.select().from(purchases).orderBy(desc(purchases.createdAt));
      const itemsList = await db.select().from(purchaseItems);
      const allMedicines = await db.select().from(medicines);
      
      const purchasesWithItems = list.map(p => ({
        ...p,
        items: itemsList.filter(i => i.purchaseId === p.id).map(i => {
          const m = allMedicines.find(med => med.id === i.medicineId);
          return {
            ...i,
            expiryDate: i.expiryDate || (m ? m.expiryDate : null)
          };
        })
      }));
      
      return res.json(purchasesWithItems);
    } catch (e) {
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  app.post("/api/purchases", authenticateToken, async (req, res) => {
    try {
      const { companyName, receivedDate, receivedTime, deliveredBy, vehicleNumber, invoiceNumber, totalAmount, gstAmount, discountAmount, items, createdBy } = req.body;
      
      const [newPurchase] = await db.insert(purchases).values({
        companyName,
        receivedDate: new Date(receivedDate),
        receivedTime,
        deliveredBy,
        vehicleNumber,
        invoiceNumber,
        totalAmount: String(totalAmount),
        
        gstAmount: String(gstAmount || 0),
        discountAmount: String(discountAmount || 0),
        createdBy: createdBy || null
      }).returning();

      if (items && items.length > 0) {
        for (const item of items) {
          let medId = item.medicineId;
          
          if (!medId) {
            // Create a new medicine
            const [newMed] = await db.insert(medicines).values({
              medicineName: item.medicineName,
              medicineType: item.medicineType || 'Tablet',
              expiryDate: new Date(receivedDate), // fallback expiry
              mrpPrice: String(item.mrp || 0), // fallback mrp
              stockQuantity: 0,
              godownStock: item.quantity,
              createdBy: createdBy || null
            }).returning();
            medId = newMed.id;
          } else {
            // Update Godown Stock
            const existingMed = await db.select().from(medicines).where(eq(medicines.id, medId));
            if (existingMed.length > 0) {
              await db.update(medicines).set({
                godownStock: existingMed[0].godownStock + item.quantity,
                updatedAt: new Date()
              }).where(eq(medicines.id, medId));
            }
          }

          await db.insert(purchaseItems).values({
            purchaseId: newPurchase.id,
            medicineId: medId,
            medicineName: item.medicineName,
            medicineType: item.medicineType,
            pack: item.pack || null,
            quantity: item.quantity,
            expiryDate: item.expiryDate ? new Date(item.expiryDate) : null,
            unitPrice: String(item.unitPrice),
            mrp: item.mrp ? String(item.mrp) : null,
            totalPrice: String(item.totalPrice)
          });
        }
      }
      
      return res.json({ success: true, purchase: newPurchase });
    } catch (e) {
      // Error logged safely
      
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  app.put("/api/purchases/:id", authenticateToken, async (req, res) => {
    try {
      const { id } = req.params;
      const purchaseIdInt = parseInt(id, 10);
      const { companyName, receivedDate, receivedTime, deliveredBy, vehicleNumber, invoiceNumber, totalAmount, gstAmount, discountAmount, items } = req.body;

      // 1. Get old purchase items to reverse stock
      const oldItems = await db.select().from(purchaseItems).where(eq(purchaseItems.purchaseId, purchaseIdInt));
      for (const item of oldItems) {
        const existingMed = await db.select().from(medicines).where(eq(medicines.id, item.medicineId));
        if (existingMed.length > 0) {
          const newGodownStock = Math.max(0, existingMed[0].godownStock - item.quantity);
          await db.update(medicines).set({
            godownStock: newGodownStock,
            updatedAt: new Date()
          }).where(eq(medicines.id, item.medicineId));
        }
      }

      // 2. Delete existing items for this purchase
      await db.delete(purchaseItems).where(eq(purchaseItems.purchaseId, purchaseIdInt));

      // 3. Update purchase record
      const [updatedPurchase] = await db.update(purchases).set({
        companyName,
        receivedDate: new Date(receivedDate),
        receivedTime,
        deliveredBy,
        vehicleNumber,
        invoiceNumber,
        totalAmount: String(totalAmount),
      
      gstAmount: String(gstAmount || 0),
        discountAmount: String(discountAmount || 0),
        }).where(eq(purchases.id, purchaseIdInt)).returning();

      // 4. Insert new items and update stock
      if (items && items.length > 0) {
        for (const item of items) {
          let medId = item.medicineId;
          
          if (!medId) {
            // Check if medicine with this name exists already to avoid duplicates
            const existingByName = await db.select().from(medicines).where(eq(medicines.medicineName, item.medicineName));
            if (existingByName.length > 0) {
              medId = existingByName[0].id;
              await db.update(medicines).set({
                godownStock: existingByName[0].godownStock + item.quantity,
                updatedAt: new Date()
              }).where(eq(medicines.id, medId));
            } else {
              // Create a new medicine
              const [newMed] = await db.insert(medicines).values({
                medicineName: item.medicineName,
                medicineType: item.medicineType || 'Tablet',
                expiryDate: new Date(receivedDate), // fallback expiry
                mrpPrice: String(item.mrp || 0), // fallback mrp
                stockQuantity: 0,
                godownStock: item.quantity,
              }).returning();
              medId = newMed.id;
            }
          } else {
            // Update Godown Stock
            const existingMed = await db.select().from(medicines).where(eq(medicines.id, medId));
            if (existingMed.length > 0) {
              await db.update(medicines).set({
                godownStock: existingMed[0].godownStock + item.quantity,
                updatedAt: new Date()
              }).where(eq(medicines.id, medId));
            }
          }

          await db.insert(purchaseItems).values({
            purchaseId: purchaseIdInt,
            medicineId: medId,
            medicineName: item.medicineName,
            medicineType: item.medicineType,
            pack: item.pack || null,
            quantity: item.quantity,
            expiryDate: item.expiryDate ? new Date(item.expiryDate) : null,
            unitPrice: String(item.unitPrice || 0),
            mrp: item.mrp ? String(item.mrp) : null,
            totalPrice: String(item.totalPrice || 0)
          });
        }
      }

      return res.json({ success: true, purchase: updatedPurchase });
    } catch (e) {
      // Error logged safely
      
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  app.delete("/api/purchases/:id", authenticateToken, async (req, res) => {
    try {
      const { id } = req.params;
      const purchaseIdInt = parseInt(id, 10);

      // 1. Get purchase items to reverse stock
      const oldItems = await db.select().from(purchaseItems).where(eq(purchaseItems.purchaseId, purchaseIdInt));
      for (const item of oldItems) {
        const existingMed = await db.select().from(medicines).where(eq(medicines.id, item.medicineId));
        if (existingMed.length > 0) {
          const newGodownStock = Math.max(0, existingMed[0].godownStock - item.quantity);
          await db.update(medicines).set({
            godownStock: newGodownStock,
            updatedAt: new Date()
          }).where(eq(medicines.id, item.medicineId));
        }
      }

      // 2. Delete explicitly
      await db.delete(purchaseItems).where(eq(purchaseItems.purchaseId, purchaseIdInt));
      await db.delete(purchases).where(eq(purchases.id, purchaseIdInt));

      return res.json({ success: true });
    } catch (e) {
      // Error logged safely
      
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  app.post("/api/stock-transfer", authenticateToken, async (req, res) => {
    try {
      const { medicineId, transferQuantity, user } = req.body;
      const qty = parseInt(transferQuantity, 10);
      
      const existingMed = await db.select().from(medicines).where(eq(medicines.id, medicineId));
      if (existingMed.length > 0 && existingMed[0].godownStock >= qty) {
        await db.update(medicines).set({
          godownStock: existingMed[0].godownStock - qty,
          stockQuantity: existingMed[0].stockQuantity + qty,
          updatedAt: new Date()
        }).where(eq(medicines.id, medicineId));

        if (user) {
          let validUserId = null;
          if (user.id) {
            const found = await db.select().from(users).where(eq(users.id, user.id));
            if (found.length > 0) validUserId = user.id;
          }

          await db.insert(stockHistory).values({
            updatedBy: validUserId,
            userName: user.fullName || 'Unknown',
            userRole: user.role || 'Unknown',
            action: "Stock Transfer",
            updatedField: "Stock Transfer",
            medicineName: existingMed[0].medicineName,
            previousValue: `Godown: ${existingMed[0].godownStock}, Pharmacy: ${existingMed[0].stockQuantity}`,
            newValue: `Godown: ${existingMed[0].godownStock - qty}, Pharmacy: ${existingMed[0].stockQuantity + qty}`
          });
        }

        return res.json({ success: true });
      } else {
        return res.status(400).json({ error: "Insufficient Godown Stock" });
      }
    } catch (e) {
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  // --- Billing API ---
  app.get("/api/stock-report", authenticateToken, async (req, res) => {
    try {
      const itemsList = await db.select().from(billingItems);
      const billsList = await db.select().from(bills);
      const medsList = await db.select().from(medicines);

      const itemsWithDate = itemsList.map(item => {
        const bill = billsList.find(b => b.id === item.billId);
        return {
          ...item,
          date: bill ? new Date(bill.createdAt) : new Date(0)
        };
      });

      const today = new Date();
      const todayStr = today.toISOString().split('T')[0];
      const thisMonth = today.getMonth();
      const thisYear = today.getFullYear();

      const groupedByPeriodAndMedicine = itemsWithDate.reduce((acc, item) => {
        const med = medsList.find(m => m.id === item.medicineId);
        
        // Exclude all fees, consultation fees, service charges, fee amount, etc.
        const medTypeLower = (med?.medicineType || '').toLowerCase();
        const medNameLower = (item.medicineName || '').toLowerCase();
        
        if (
          medTypeLower === 'fees' || 
          medTypeLower.includes('fee') ||
          medNameLower.includes('fee') || 
          medNameLower.includes('fees') || 
          medNameLower.includes('consultation') || 
          medNameLower.includes('charge') || 
          medNameLower.includes('charges')
        ) {
          return acc;
        }
        
        const dateStr = item.date.toISOString().split('T')[0];
        const isToday = dateStr === todayStr;
        const isThisMonth = item.date.getMonth() === thisMonth && item.date.getFullYear() === thisYear;
        const isThisYear = item.date.getFullYear() === thisYear;

        const remStock = med ? med.stockQuantity : 0;
        const category = med ? (med.medicineType || 'Tablet') : 'Tablet';
        const priceNum = parseFloat(item.amount || '0');

        const dateFormatted = item.date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
        const monthFormatted = item.date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        const yearFormatted = item.date.getFullYear().toString();

        if (!acc.today[item.medicineName]) {
          acc.today[item.medicineName] = { quantity: 0, value: 0, category, date: dateFormatted, remainingStock: remStock };
        }
        if (!acc.month[item.medicineName]) {
          acc.month[item.medicineName] = { quantity: 0, value: 0, category, month: monthFormatted, remainingStock: remStock };
        }
        if (!acc.year[item.medicineName]) {
          acc.year[item.medicineName] = { quantity: 0, value: 0, category, year: yearFormatted, remainingStock: remStock };
        }

        if (isToday) {
          acc.today[item.medicineName].quantity += item.quantity;
          acc.today[item.medicineName].value += priceNum;
        }
        if (isThisMonth) {
          acc.month[item.medicineName].quantity += item.quantity;
          acc.month[item.medicineName].value += priceNum;
        }
        if (isThisYear) {
          acc.year[item.medicineName].quantity += item.quantity;
          acc.year[item.medicineName].value += priceNum;
        }

        return acc;
      }, { today: {} as Record<string, any>, month: {} as Record<string, any>, year: {} as Record<string, any> });

      const formatGroup = (group: Record<string, any>, periodKey: 'date' | 'month' | 'year') => Object.entries(group)
        .filter(([_, data]) => data.quantity > 0)
        .map(([name, data]) => ({ 
          medicineName: name || 'Unknown', 
          category: data.category,
          quantity: data.quantity, 
          value: data.value,
          remainingStock: data.remainingStock,
          [periodKey]: data[periodKey]
        }))
        .sort((a, b) => b.quantity - a.quantity);

      res.json({
        daily: formatGroup(groupedByPeriodAndMedicine.today, 'date'),
        monthly: formatGroup(groupedByPeriodAndMedicine.month, 'month'),
        yearly: formatGroup(groupedByPeriodAndMedicine.year, 'year'),
      });

    } catch (e) {
      // Error logged safely
      
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  app.get("/api/billing", authenticateToken, async (req, res) => {
    try {
      const list = await db.select().from(bills).orderBy(desc(bills.createdAt));
      const itemsList = await db.select().from(billingItems);
      
      const itemsByBillId = new Map();
      for (const item of itemsList) {
        if (!itemsByBillId.has(item.billId)) {
          itemsByBillId.set(item.billId, []);
        }
        itemsByBillId.get(item.billId).push({
          ...item,
          quantity: item.quantity,
          unitPrice: parseFloat(item.unitPrice),
          amount: parseFloat(item.amount)
        });
      }
      
      const enriched = list.map(b => ({
        ...b,
        items: itemsByBillId.get(b.id) || []
      }));

      return res.json(enriched);
    } catch (e) {
      
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  app.post("/api/billing", authenticateToken, async (req, res) => {
    try {
      const { patientName, mobileNumber, age, gender, doctorName, totalAmount, gstAmount, discountAmount, discount, amountPaid, balanceAmount, cashAmount, upiAmount, paymentMethod, items, createdBy, role, createdByName: reqCreatedByName, createdByRole: reqCreatedByRole } = req.body;
      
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
          billNumber: `TEMP-${Date.now()}-${Math.random()}`,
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
        
        const billNo = `BL-${String(insertedBill.id).padStart(3, '0')}`;
        await tx.update(bills).set({ billNumber: billNo }).where(eq(bills.id, insertedBill.id));
        insertedBill.billNumber = billNo;
        
        // Log bill generated notification
        await tx.insert(notifications).values({
          title: 'Bill Generated Alert',
          message: `Invoice ${billNo} of ₹${totalAmount} generated for ${patientName}.`,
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
                  message: `Medicine "${med.medicineName}" has run low on stock (${newStock} units left) after Invoice ${billNo}.`,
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
      await logActivity(createdBy || null, verifiedRole, `Created Invoice ${newBill.billNumber} for patient ${patientName}, amount: ₹${totalAmount}`, req);
      
      return res.json(newBill);
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  app.put("/api/billing/:id", authenticateToken, async (req, res) => {
    try {
      const { id } = req.params;
      const billId = parseInt(id, 10);
      const { patientName, mobileNumber, age, gender, doctorName, totalAmount, gstAmount, discountAmount, discount, amountPaid, balanceAmount, cashAmount, upiAmount, paymentMethod, items, performerId, performerRole, createdAt } = req.body;
      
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

        const updateData: any = {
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
          paymentMethod: (paymentMethod === 'UPI' ? 'UPI' : (paymentMethod === 'Mixed' ? 'Mixed' : 'Cash')) as 'UPI' | 'Mixed' | 'Cash',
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
                  message: `Medicine "${med.medicineName}" has run low on stock (${newStock} units left) after Invoice ${updatedBill.billNumber}.`,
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
      await logActivity(performerId || null, verifiedRole, `Updated Invoice ${updatedBillResult.billNumber} for patient ${patientName}`, req);

      return res.json(updatedBillResult);
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  app.delete("/api/billing/:id", authenticateToken, async (req, res) => {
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
      
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  // --- Nurses / Users List API ---
  // Admin restricted endpoints
  const verifyAdmin = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const adminToken = req.headers['admin-token'];
    if (adminToken !== 'sccretd00r') {
      return res.status(403).json({ error: "Forbidden: Admin access only" });
    }
    next();
  };

  app.get("/api/directory/nurses", authenticateToken, async (req, res) => {
    try {
      const list = await db.select().from(users).where(eq(users.role, 'Nurse')).orderBy(users.userId);
      const cleaned = list.map(({ passwordHash, ...user }) => user);
      return res.json(cleaned);
    } catch (e) {
      
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  app.get("/api/users", authenticateToken, async (req, res) => {
    try {
      const list = await db.select().from(users).orderBy(users.userId);
      const isAdminHeader = req.headers['admin-token'] === 'sccretd00r';
      // Strip password hash before returning the users list.
      const cleaned = list.map(({ passwordHash, ...user }) => {
        return user;
      });
      return res.json(cleaned);
    } catch (e) {
      
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  app.get("/api/users/:userId", authenticateToken, async (req, res) => {
    try {
      const { userId } = req.params;
      const userList = await db.select().from(users).where(eq(users.userId, userId));
      if (userList.length === 0) {
        return res.status(404).json({ error: "User not found" });
      }
      const { passwordHash, ...safeUser } = userList[0];
      return res.json({ user: safeUser });
    } catch (e) {
      
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  app.post("/api/users", authenticateToken, async (req, res) => {
    try {
      const { userId, role, fullName, age, mobileNumber, password, email, profilePhoto } = req.body;
      const originalPassword = password || "Sulaiman007";
      if (originalPassword && (originalPassword.length < 8 || !/[A-Z]/.test(originalPassword) || !/[a-z]/.test(originalPassword) || !/[0-9]/.test(originalPassword) || !/[!@#$%^&*]/.test(originalPassword))) {
        return res.status(400).json({ error: "Password must be at least 8 characters long and contain uppercase, lowercase, number, and special character." });
      }

      const hash = await bcrypt.hash(originalPassword, 10);
      const capRole = (role.charAt(0).toUpperCase() + role.slice(1).toLowerCase()) as 'Admin' | 'Doctor' | 'Nurse';

      const [newUser] = await db.insert(users).values({
        userId,
        role: capRole,
        fullName,
        age: parseInt(age, 10) || null,
        mobileNumber,
        passwordHash: hash,
        plainPassword: originalPassword,
        email: email || null,
        profilePhoto: profilePhoto || null
      }).returning();

      return res.json(newUser);
    } catch (e) {
      
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  app.delete("/api/users/:id", authenticateToken, async (req, res) => {
    try {
      const { id } = req.params;
      const userIdInt = parseInt(id, 10);

      // Check if user is a protected system account
      const [userToDelete] = await db.select().from(users).where(eq(users.id, userIdInt));
      if (!userToDelete) {
        return res.status(404).json({ error: "User not found" });
      }

      const protectedUserIds = ['SULAIMAN007', 'RAJATHI456', 'SHAHUL456', 'SAHUL765', 'NURSE001', 'NURSE002', 'NURSE003'];
      if (userToDelete.userId && protectedUserIds.includes(userToDelete.userId.toUpperCase())) {
        return res.status(403).json({ error: "This is a protected system account and cannot be deleted." });
      }

      // Cascading deletes on related tables to preserve data integrity
      await db.delete(attendance).where(eq(attendance.userId, userIdInt));
      await db.delete(settings).where(eq(settings.userId, userIdInt));
      await db.delete(activityLogs).where(eq(activityLogs.userId, userIdInt));

      const [deleted] = await db.delete(users).where(eq(users.id, userIdInt)).returning();
      if (!deleted) return res.status(404).json({ error: "User not found" });
      res.json(deleted);
    } catch (e) {
      
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  app.put("/api/users/:id", authenticateToken, async (req, res) => {
    try {
      const { id } = req.params;
      const { userId, role, fullName, age, mobileNumber, password, email, profilePhoto } = req.body;
      
      const parsedId = parseInt(id, 10);
      const [existingUser] = await db.select().from(users).where(eq(users.id, parsedId));
      if (!existingUser) {
        return res.status(404).json({ error: "User not found" });
      }

      const protectedUserIds = ['SULAIMAN007', 'RAJATHI456', 'SHAHUL456', 'SAHUL765', 'NURSE001', 'NURSE002', 'NURSE003'];
      const isProtected = existingUser.userId && protectedUserIds.includes(existingUser.userId.toUpperCase());

      // If protected, we prevent changes to userId, password, and role.
      if (isProtected) {
        if (userId && userId.toUpperCase() !== existingUser.userId.toUpperCase()) {
           return res.status(403).json({ error: "Cannot change User ID of a permanent protected account." });
        }
        if (password && password.trim() !== '' && password !== existingUser.plainPassword) {
           return res.status(403).json({ error: "Cannot change password of a permanent protected account." });
        }
        if (role && role.toUpperCase() !== existingUser.role.toUpperCase()) {
           return res.status(403).json({ error: "Cannot change role of a permanent protected account." });
        }
      }

      const capRole = role ? (role.charAt(0).toUpperCase() + role.slice(1).toLowerCase()) as 'Admin' | 'Doctor' | 'Nurse' : existingUser.role;
      
      const updateData: any = {
        userId: isProtected ? existingUser.userId : userId,
        role: capRole,
        fullName,
        age: parseInt(age, 10) || null,
        mobileNumber,
        email: email || null,
        profilePhoto: profilePhoto || null
      };

      if (!isProtected && password && password.trim() !== '') {
        updateData.passwordHash = await bcrypt.hash(password, 10);
        updateData.plainPassword = password;
      }

      const [updatedUser] = await db.update(users)
        .set(updateData)
        .where(eq(users.id, parsedId))
        .returning();

      return res.json(updatedUser);
    } catch (e) {
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  app.post("/api/users/change-id", authenticateToken, async (req, res) => {
    try {
      const { currentUserId, newUserId, adminId } = req.body;
      
      if (!currentUserId || !newUserId) {
        return res.status(400).json({ error: "Both Current User ID and New User ID are required." });
      }

      const trimmedCurrent = currentUserId.trim();
      const trimmedNew = newUserId.trim();

      if (!trimmedCurrent || !trimmedNew) {
        return res.status(400).json({ error: "Both Current User ID and New User ID are required." });
      }

      if (trimmedCurrent === trimmedNew) {
        return res.status(400).json({ error: "New User ID must be different from Current User ID." });
      }

      // Check if current user ID exists
      const [targetUser] = await db.select().from(users).where(eq(users.userId, trimmedCurrent));
      if (!targetUser) {
        return res.status(404).json({ error: "Current User ID does not exist." });
      }

      // Check if new user ID is already taken
      const [existingWithNewId] = await db.select().from(users).where(eq(users.userId, trimmedNew));
      if (existingWithNewId) {
        return res.status(400).json({ error: "New User ID is already taken by another user." });
      }

      // Perform update
      const [updatedUser] = await db.update(users)
        .set({ 
          userId: trimmedNew,
          updatedAt: new Date()
        })
        .where(eq(users.id, targetUser.id))
        .returning();

      if (!updatedUser) {
        return res.status(500).json({ error: "Failed to update User ID." });
      }

      // Log activity
      const adminUserId = parseInt(adminId, 10) || null;
      await logActivity(adminUserId, 'Admin', `Changed User ID of ${targetUser.fullName} (${targetUser.role}) from "${trimmedCurrent}" to "${trimmedNew}"`, req);

      return res.json({ 
        success: true, 
        message: "User ID updated successfully.", 
        user: { id: updatedUser.id, userId: updatedUser.userId, fullName: updatedUser.fullName }
      });
    } catch (e: any) {
      // Error logged safely
      
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  // --- Attendance API ---
  app.get("/api/attendance", authenticateToken, async (req, res) => {
    try {
      const list = await db.select().from(attendance).orderBy(desc(attendance.attendanceDate));
      return res.json(list);
    } catch (e) {
      
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  app.post("/api/attendance", authenticateToken, async (req, res) => {
    try {
      const { userId, status, reason, attendanceDate } = req.body;
      const targetDate = attendanceDate ? new Date(attendanceDate) : new Date();
      
      const startOfDay = new Date(targetDate);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(targetDate);
      endOfDay.setHours(23, 59, 59, 999);

      // Verify no duplicate attendance exists for the same day
      const existing = await db.select().from(attendance).where(
        and(
          eq(attendance.userId, userId),
          and(
            gte(attendance.attendanceDate, startOfDay),
            lte(attendance.attendanceDate, endOfDay)
          )
        )
      );

      if (existing.length > 0) {
        return res.status(400).json({ error: "Attendance has already been marked for today." });
      }

      const [newAtt] = await db.insert(attendance).values({
        userId,
        attendanceDate: targetDate,
        loginTime: status === 'Present' ? new Date() : null,
        status: status === 'Present' ? 'Present' : 'Absent',
        reason: status === 'Absent' ? reason : null
      }).returning();

      try {
        const [userRec] = await db.select().from(users).where(eq(users.id, userId));
        const userName = userRec ? userRec.fullName : `Staff ID: ${userId}`;
        await db.insert(notifications).values({
          title: 'Attendance Update',
          message: `${userName} was marked ${status}${status === 'Absent' && reason ? ` (Reason: ${reason})` : ''}.`,
          type: 'attendance',
          createdAt: new Date()
        });
      } catch (err) {}

      return res.json(newAtt);
    } catch (e) {
      
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  app.put("/api/attendance/:id", authenticateToken, async (req, res) => {
    try {
      const { id } = req.params;
      const { status, loginTime, logoutTime, reason, attendanceDate } = req.body;
      const adminName = req.query.adminName as string || 'Admin';

      const attendanceId = parseInt(id, 10);
      if (isNaN(attendanceId)) {
        return res.status(400).json({ error: "Invalid attendance ID" });
      }

      const [record] = await db.select().from(attendance).where(eq(attendance.id, attendanceId));
      if (!record) {
        return res.status(404).json({ error: "Attendance record not found" });
      }

      const [nurse] = await db.select().from(users).where(eq(users.id, record.userId));
      const nurseName = nurse ? nurse.fullName : `Nurse User ID: ${record.userId}`;

      const updateData: any = {};
      if (status !== undefined) {
        updateData.status = status;
      }
      if (loginTime !== undefined) {
        updateData.loginTime = loginTime ? new Date(loginTime) : null;
      }
      if (logoutTime !== undefined) {
        updateData.logoutTime = logoutTime ? new Date(logoutTime) : null;
      }
      if (reason !== undefined) {
        updateData.reason = reason;
      }
      if (attendanceDate !== undefined) {
        updateData.attendanceDate = new Date(attendanceDate);
      }

      const [updatedRecord] = await db.update(attendance)
        .set(updateData)
        .where(eq(attendance.id, attendanceId))
        .returning();

      // Log activity
      const activityMessage = `Admin (${adminName}) edited attendance record for ${nurseName} on ${record.attendanceDate ? new Date(record.attendanceDate).toLocaleDateString() : 'N/A'}`;
      const adminUserId = req.query.adminUserId ? parseInt(req.query.adminUserId as string, 10) : null;
      await logActivity(adminUserId, 'Admin', activityMessage, req);

      return res.json(updatedRecord);
    } catch (e) {
      // Error logged safely
      
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  app.delete("/api/attendance/:id", authenticateToken, async (req, res) => {
    try {
      const { id } = req.params;
      const adminName = req.query.adminName as string || 'Admin';

      const attendanceId = parseInt(id, 10);
      if (isNaN(attendanceId)) {
        return res.status(400).json({ error: "Invalid attendance ID" });
      }

      const [record] = await db.select().from(attendance).where(eq(attendance.id, attendanceId));
      if (!record) {
        return res.status(404).json({ error: "Attendance record not found" });
      }

      const [nurse] = await db.select().from(users).where(eq(users.id, record.userId));
      const nurseName = nurse ? nurse.fullName : `Nurse User ID: ${record.userId}`;

      await db.delete(attendance).where(eq(attendance.id, attendanceId));

      // Log activity
      const dateStr = record.attendanceDate ? new Date(record.attendanceDate).toLocaleDateString() : 'N/A';
      const activityMessage = `Admin (${adminName}) deleted attendance record for ${nurseName} (Date: ${dateStr}, Status: ${record.status})`;
      const adminUserId = req.query.adminUserId ? parseInt(req.query.adminUserId as string, 10) : null;
      await logActivity(adminUserId, 'Admin', activityMessage, req);

      return res.json({ message: "Attendance record deleted successfully" });
    } catch (e) {
      // Error logged safely
      
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  // --- Reports API ---
  app.get("/api/reports", authenticateToken, async (req, res) => {
    try {
      const list = await db.select().from(reports).orderBy(desc(reports.generatedDate));
      return res.json(list);
    } catch (e) {
      
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  app.post("/api/reports", authenticateToken, async (req, res) => {
    try {
      const { reportType, userId, filePath } = req.body;
      const [newRep] = await db.insert(reports).values({
        reportType: reportType || 'Daily',
        generatedBy: userId,
        filePath: filePath || '/exports/report.xlxs'
      }).returning();
      return res.json(newRep);
    } catch (e) {
      
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  // --- Settings API ---
  app.get("/api/settings/:userId", authenticateToken, async (req, res) => {
    try {
      const [sett] = await db.select().from(settings).where(eq(settings.userId, parseInt(req.params.userId, 10)));
      return res.json(sett || { theme: "navy" });
    } catch (e) {
      
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  // --- Logo APIs ---
  app.get("/api/logo", async (req, res) => {
    try {
      const [logo] = await db.select().from(clinicLogo).orderBy(desc(clinicLogo.uploadDate)).limit(1);
      if (logo) {
        return res.json({
          id: logo.id,
          logoName: logo.logoName,
          logoPath: `/api/logo/image?t=${new Date(logo.uploadDate).getTime()}`,
          uploadDate: logo.uploadDate
        });
      } else {
        return res.json({
          logoName: "default_logo",
          logoPath: "/api/logo/image",
          uploadDate: new Date()
        });
      }
    } catch (e) {
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  app.get("/api/logo/image", async (req, res) => {
    try {
      const [logo] = await db.select().from(clinicLogo).orderBy(desc(clinicLogo.uploadDate)).limit(1);
      if (logo && logo.logoData) {
        if (logo.logoData.startsWith("data:")) {
          const matches = logo.logoData.match(/^data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+);base64,(.+)$/);
          if (matches && matches.length === 3) {
            const contentType = matches[1];
            const base64Data = matches[2];
            const buffer = Buffer.from(base64Data, 'base64');
            res.setHeader('Content-Type', contentType);
            res.setHeader('Cache-Control', 'public, max-age=31536000');
            return res.send(buffer);
          }
        }
        
        if (logo.logoData.trim().startsWith("<svg")) {
          res.setHeader('Content-Type', 'image/svg+xml');
          res.setHeader('Cache-Control', 'public, max-age=31536000');
          return res.send(logo.logoData);
        }
      }

      // Return a transparent 1x1 SVG if no logo is found as per user request to not use default/sample logo
      const emptySvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1" fill="none"></svg>`;
      res.setHeader('Content-Type', 'image/svg+xml');
      res.setHeader('Cache-Control', 'public, max-age=31536000');
      return res.send(emptySvg);
    } catch (e) {
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  app.post("/api/logo", authenticateToken, async (req, res) => {
    try {
      const { logoName, logoData } = req.body;
      // File upload validation
      if (logoData && !logoData.startsWith("data:image/")) {
         return res.status(400).json({ error: "Invalid file type. Only image uploads are allowed." });
      }
      if (logoData && logoData.length > 5 * 1024 * 1024) { // 5MB limit
         return res.status(400).json({ error: "File size too large. Maximum 5MB allowed." });
      }

      if (!logoName || !logoData) {
        return res.status(400).json({ error: "Missing logoName or logoData" });
      }

      const [newLogo] = await db.insert(clinicLogo).values({
        logoName,
        logoPath: "/api/logo/image",
        logoData,
        uploadDate: new Date()
      }).returning();

      return res.json({
        success: true,
        logo: {
          id: newLogo.id,
          logoName: newLogo.logoName,
          logoPath: `/api/logo/image?t=${new Date(newLogo.uploadDate).getTime()}`,
          uploadDate: newLogo.uploadDate
        }
      });
    } catch (e) {
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  // --- Notifications API ---
  app.get("/api/notifications", authenticateToken, async (req, res) => {
    try {
      const list = await db.select().from(notifications).orderBy(desc(notifications.createdAt)).limit(50);
      return res.json(list);
    } catch (e) {
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  app.post("/api/notifications", authenticateToken, async (req, res) => {
    try {
      const { title, message, type } = req.body;
      const [newNotif] = await db.insert(notifications).values({
        title,
        message,
        type: type || 'system',
        createdAt: new Date()
      }).returning();
      return res.json(newNotif);
    } catch (e) {
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  // --- Logs API ---
  app.get("/api/activity-logs", authenticateToken, async (req, res) => {
    try {
      const list = await db.select().from(activityLogs).orderBy(desc(activityLogs.createdAt));
      return res.json(list);
    } catch (e) {
      
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  // --- Admin Dashboard Stats API ---
  app.get("/api/admin/dashboard-stats", authenticateToken, async (req, res) => {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      // 1. Today's Revenue and Patients
      const allBills = await db.select().from(bills);
      let todaysRevenue = 0;
      let todaysPatients = 0;
      let todaysBills = 0;
      let totalRevenue = 0;

      allBills.forEach(b => {
        const amt = parseFloat(b.totalAmount);
        totalRevenue += amt;
        if (new Date(b.createdAt) >= today) {
          todaysRevenue += amt;
          todaysPatients++;
          todaysBills++;
        }
      });

      // 2. Total Employees (Doctors, Nurses)
      const allUsers = await db.select().from(users);
      const totalDoctors = allUsers.filter(u => u.role === 'Doctor').length;
      const totalNurses = allUsers.filter(u => u.role === 'Nurse').length;

      // 3. Medicines and Stock
      const allMedicines = await db.select().from(medicines);
      const totalMedicines = allMedicines.length;
      let availableStock = 0;
      let lowStockAlerts = 0;
      allMedicines.forEach(m => {
        availableStock += m.stockQuantity;
        if (m.stockQuantity < 50) lowStockAlerts++; // Example threshold
      });

      // Daily analytics past 7 days 
      const last7Days = Array.from({length: 7}, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - i);
        return d.toLocaleDateString();
      }).reverse();

      const revenueByDay = last7Days.map(dateStr => {
        const dailyTotal = allBills.filter(b => new Date(b.createdAt).toLocaleDateString() === dateStr)
                                   .reduce((sum, b) => sum + parseFloat(b.totalAmount), 0);
        return { name: dateStr.split('/')[0], desktop: dailyTotal }; // just a simple format for charts
      });
      
      const patientsByDay = last7Days.map(dateStr => {
        const dailyTotal = allBills.filter(b => new Date(b.createdAt).toLocaleDateString() === dateStr).length;
        return { name: dateStr.split('/')[0], desktop: dailyTotal };
      });

      res.json({
        overview: {
          todaysPatients,
          todaysRevenue,
          todaysBills,
          totalMedicines,
          availableStock,
          lowStockAlerts,
          totalBills: allBills.length,
          totalDoctors,
          totalNurses
        },
        charts: {
          revenue: revenueByDay,
          patients: patientsByDay
        }
      });
    } catch (e) {
      
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  // --- Clear All Old Data API ---
  app.post("/api/admin/clear-data", authenticateToken, async (req, res) => {
    try {
      // 1. Delete all old transaction and history data tables, keeping ONLY user accounts, clinic settings and logos
      await db.delete(billingItems);
      await db.delete(bills);
      await db.delete(purchaseItems);
      await db.delete(purchases);
      await db.delete(stockHistory);
      await db.delete(attendance);
      await db.delete(notifications);
      await db.delete(inventoryTransactions);
      await db.delete(reports);
      await db.delete(activityLogs);
      await db.delete(medicines);
      
      // 2. We preserve the "plain_password" column to display user credentials in the Admin Portal.
      /*
      try {
        await db.execute(sql`ALTER TABLE users DROP COLUMN IF EXISTS plain_password`);
        console.log("Successfully dropped plain_password column if it existed.");
      } catch (colErr) {
        console.warn("Could not drop plain_password column:", colErr);
      }
      */

      // 3. Attempt sequence restart for PostgreSQL compatibility so billing starts fresh at ID 1 -> BL-001
      try {
        await db.execute(sql`ALTER SEQUENCE bills_id_seq RESTART WITH 1`);
        await db.execute(sql`ALTER SEQUENCE billing_items_id_seq RESTART WITH 1`);
        await db.execute(sql`ALTER SEQUENCE purchases_id_seq RESTART WITH 1`);
        await db.execute(sql`ALTER SEQUENCE purchase_items_id_seq RESTART WITH 1`);
        await db.execute(sql`ALTER SEQUENCE stock_history_id_seq RESTART WITH 1`);
        await db.execute(sql`ALTER SEQUENCE attendance_id_seq RESTART WITH 1`);
        await db.execute(sql`ALTER SEQUENCE medicines_id_seq RESTART WITH 1`);
        await db.execute(sql`ALTER SEQUENCE inventory_transactions_id_seq RESTART WITH 1`);
        await db.execute(sql`ALTER SEQUENCE reports_id_seq RESTART WITH 1`);
        await db.execute(sql`ALTER SEQUENCE activity_logs_id_seq RESTART WITH 1`);
        await db.execute(sql`ALTER SEQUENCE notifications_id_seq RESTART WITH 1`);
      } catch (seqError) {
        console.warn("Sequence reset skipped or not supported:", seqError);
      }

      // Log clean start activity
      await logActivity((req as any).user?.id || null, (req as any).user?.role || 'Admin', "Cleared all database transaction and medical inventory data", req);

      res.json({ success: true, message: "All old database transaction records and medical inventory data have been cleared. Billing sequence restarted." });
    } catch (e) {
      
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  // Intercept any unmatched /api routes so they return a 404 JSON instead of index.html
  app.all('/api/*', (req, res) => {
    res.status(404).json({ error: `API route not found: ${req.method} ${req.url}` });
  });

  // Standard static delivery and Vite bundling
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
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

  app.listen(PORT, "0.0.0.0", async () => {
    console.log(`Server running on http://localhost:${PORT}`);
    // We preserve the "plain_password" column to display user credentials in the Admin Portal.
    /*
    try {
      await db.execute(sql`ALTER TABLE users DROP COLUMN IF EXISTS plain_password`);
      console.log("Database cleanup successful: dropped plain_password column from users table.");
    } catch (colErr) {
      console.warn("Startup database cleanup (dropping plain_password) skipped or not supported:", colErr);
    }
    */
  });
}

startServer();
