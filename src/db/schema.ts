import { relations } from 'drizzle-orm';
import { 
  pgTable, 
  serial, 
  text, 
  timestamp, 
  varchar, 
  numeric, 
  integer,
  boolean,
  pgEnum
} from 'drizzle-orm/pg-core';

// Enums
export const roleEnum = pgEnum('role', ['Admin', 'Doctor', 'Nurse']);
export const statusEnum = pgEnum('user_status', ['Active', 'Inactive']);
export const paymentMethodEnum = pgEnum('payment_method', ['Cash', 'UPI', 'Mixed']);
export const reportTypeEnum = pgEnum('report_type', ['Daily', 'Weekly', 'Monthly', 'Yearly']);
export const transactionTypeEnum = pgEnum('transaction_type', ['Add', 'Edit', 'Sale', 'Delete']);
export const attendanceStatusEnum = pgEnum('attendance_status', ['Present', 'Absent']);
// export const medicineTypeEnum = pgEnum('medicine_type', ['Tablet', 'Syrup', 'Injection', 'Capsule', 'Drops', 'Cream', 'Ointment', 'Powder', 'Others']);

// 1. Users Table
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').unique(), // Firebase Auth UID (added for cloudsql compatibility)
  role: roleEnum('role').notNull(),
  userId: varchar('user_id', { length: 50 }).notNull().unique(), // SULAIMAN007 etc
  passwordHash: text('password_hash').notNull(),
  plainPassword: text('plain_password'),
  fullName: varchar('full_name', { length: 255 }),
  mobileNumber: varchar('mobile_number', { length: 15 }),
  age: integer('age'),
  email: text('email'),
  profilePhoto: text('profile_photo'),
  themePreference: varchar('theme_preference', { length: 50 }).default('dark'),
  lastLogin: timestamp('last_login'),
  lastLogout: timestamp('last_logout'),
  status: statusEnum('status').default('Active').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 2. Medicines Table
export const medicines = pgTable('medicines', {
  id: serial('id').primaryKey(),
  medicineName: varchar('medicine_name', { length: 255 }).notNull(),
  medicineType: varchar('medicine_type', { length: 255 }),
  expiryDate: timestamp('expiry_date').notNull(), // standard date
  mrpPrice: numeric('mrp_price', { precision: 10, scale: 2 }).notNull(),
  stockQuantity: integer('stock_quantity').default(0).notNull(), // Pharmacy Stock
  godownStock: integer('godown_stock').default(0).notNull(), // Godown Stock
  createdBy: integer('created_by'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 2.1 Purchases Table
export const purchases = pgTable('purchases', {
  id: serial('id').primaryKey(),
  companyName: varchar('company_name', { length: 255 }),
  receivedDate: timestamp('received_date').notNull(),
  receivedTime: varchar('received_time', { length: 20 }),
  deliveredBy: varchar('delivered_by', { length: 255 }).notNull(),
  vehicleNumber: varchar('vehicle_number', { length: 50 }),
  invoiceNumber: varchar('invoice_number', { length: 100 }).notNull(),
  totalAmount: numeric('total_amount', { precision: 10, scale: 2 }).notNull(),
  gstAmount: numeric('gst_amount', { precision: 10, scale: 2 }).default('0'),
  discountAmount: numeric('discount_amount', { precision: 10, scale: 2 }).default('0'),
  createdBy: integer('created_by'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 2.2 Purchase Items Table
export const purchaseItems = pgTable('purchase_items', {
  id: serial('id').primaryKey(),
  purchaseId: integer('purchase_id').references(() => purchases.id, { onDelete: 'cascade' }).notNull(),
  medicineId: integer('medicine_id').references(() => medicines.id, { onDelete: 'set null' }),
  medicineName: varchar('medicine_name', { length: 255 }).notNull(),
  medicineType: varchar('medicine_type', { length: 255 }),
  pack: varchar('pack', { length: 255 }),
  quantity: integer('quantity').notNull(),
  expiryDate: timestamp('expiry_date'),
  unitPrice: numeric('unit_price', { precision: 10, scale: 2 }).notNull(),
  mrp: numeric('mrp', { precision: 10, scale: 2 }),
  totalPrice: numeric('total_price', { precision: 10, scale: 2 }).notNull(),
});

// 3. Billing Table
export const bills = pgTable('bills', {
  id: serial('id').primaryKey(),
  billNumber: varchar('bill_number', { length: 50 }).notNull().unique(),
  patientName: varchar('patient_name', { length: 255 }).notNull(),
  mobileNumber: varchar('mobile_number', { length: 15 }),
  age: integer('age'),
  gender: varchar('gender', { length: 20 }),
  doctorName: varchar('doctor_name', { length: 255 }).notNull(),
  totalAmount: numeric('total_amount', { precision: 10, scale: 2 }).notNull(),
  discount: numeric('discount', { precision: 10, scale: 2 }).default('0').notNull(),
  amountPaid: numeric('amount_paid', { precision: 10, scale: 2 }).default('0'),
  balanceAmount: numeric('balance_amount', { precision: 10, scale: 2 }).default('0'),
  cashAmount: numeric('cash_amount', { precision: 10, scale: 2 }).default('0'),
  upiAmount: numeric('upi_amount', { precision: 10, scale: 2 }).default('0'),
  paymentMethod: paymentMethodEnum('payment_method').notNull(),
  createdBy: integer('created_by'),
  createdByName: varchar('created_by_name', { length: 255 }),
  createdByRole: varchar('created_by_role', { length: 50 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 4. Billing Items Table
export const billingItems = pgTable('billing_items', {
  id: serial('id').primaryKey(),
  billId: integer('bill_id').references(() => bills.id, { onDelete: 'cascade' }).notNull(),
  medicineId: integer('medicine_id'),
  medicineName: varchar('medicine_name', { length: 255 }).notNull(),
  quantity: integer('quantity').notNull(),
  unitPrice: numeric('unit_price', { precision: 10, scale: 2 }).notNull(),
  amount: numeric('amount', { precision: 10, scale: 2 }).notNull(),
});

// 5. Inventory Transactions Table
export const inventoryTransactions = pgTable('inventory_transactions', {
  id: serial('id').primaryKey(),
  medicineId: integer('medicine_id'),
  transactionType: transactionTypeEnum('transaction_type').notNull(),
  quantity: integer('quantity').notNull(),
  stockBefore: integer('stock_before').notNull(),
  stockAfter: integer('stock_after').notNull(),
  performedBy: integer('performed_by'),
  transactionDate: timestamp('transaction_date').defaultNow().notNull(),
});

// 6. Attendance Table
export const attendance = pgTable('attendance', {
  id: serial('id').primaryKey(),
  userId: integer('user_id'),
  nurseName: varchar('nurse_name', { length: 255 }),
  attendanceDate: timestamp('attendance_date').notNull(),
  loginTime: timestamp('login_time'),
  logoutTime: timestamp('logout_time'),
  status: attendanceStatusEnum('status').notNull(),
  reason: text('reason'),
});

// 7. Activity Logs Table
export const activityLogs = pgTable('activity_logs', {
  id: serial('id').primaryKey(),
  userId: integer('user_id'),
  role: roleEnum('role'), 
  activity: text('activity').notNull(),
  ipAddress: varchar('ip_address', { length: 45 }),
  deviceInfo: text('device_info'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 8. Reports Table
export const reports = pgTable('reports', {
  id: serial('id').primaryKey(),
  reportType: reportTypeEnum('report_type').notNull(),
  generatedBy: integer('generated_by'),
  generatedDate: timestamp('generated_date').defaultNow().notNull(),
  filePath: text('file_path').notNull(),
});

// 9. Settings Table
export const settings = pgTable('settings', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').notNull().unique(),
  theme: varchar('theme', { length: 50 }).default('light'),
  profilePhoto: text('profile_photo'),
  mobileNumber: varchar('mobile_number', { length: 15 }),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 10. Clinic Logo Table
export const clinicLogo = pgTable('clinic_logo', {
  id: serial('id').primaryKey(),
  logoName: varchar('logo_name', { length: 255 }).notNull(),
  logoPath: text('logo_path').notNull(),
  logoData: text('logo_data'),
  uploadDate: timestamp('upload_date').defaultNow().notNull(),
});

// 11. Notifications Table
export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  title: varchar('title', { length: 255 }).notNull(),
  message: text('message').notNull(),
  type: varchar('type', { length: 50 }).notNull(), // 'low_stock', 'bill_generated', 'system'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 12. Stock History Table
export const stockHistory = pgTable('stock_history', {
  id: serial('id').primaryKey(),
  updatedBy: integer('updated_by').references(() => users.id),
  userName: varchar('user_name', { length: 255 }).notNull(),
  userRole: varchar('user_role', { length: 50 }).notNull(),
  action: varchar('action', { length: 255 }).notNull(), // Action Type, e.g. "Add", "Edit", "Transfer"
  updatedField: varchar('updated_field', { length: 255 }), // e.g. "Quantity", "Price", "All details", etc.
  medicineName: varchar('medicine_name', { length: 255 }).notNull(),
  previousValue: text('previous_value'),
  newValue: text('new_value'),
  oldPharmacyStock: integer('old_pharmacy_stock'),
  newPharmacyStock: integer('new_pharmacy_stock'),
  oldGodownStock: integer('old_godown_stock'),
  newGodownStock: integer('new_godown_stock'),
  oldTotalStock: integer('old_total_stock'),
  newTotalStock: integer('new_total_stock'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 13. Login History Table
export const loginHistory = pgTable('login_history', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id),
  userName: varchar('user_name', { length: 255 }).notNull(),
  userRole: varchar('user_role', { length: 50 }).notNull(),
  loginTime: timestamp('login_time').notNull(),
  logoutTime: timestamp('logout_time'),
});

// === Relationships ===

export const usersRelations = relations(users, ({ many, one }) => ({
  medicines: many(medicines),
  bills: many(bills),
  inventoryTransactions: many(inventoryTransactions),
  attendance: many(attendance),
  activityLogs: many(activityLogs),
  reports: many(reports),
  settings: one(settings, {
    fields: [users.id],
    references: [settings.userId],
  })
}));

export const medicinesRelations = relations(medicines, ({ one, many }) => ({
  creator: one(users, {
    fields: [medicines.createdBy],
    references: [users.id],
  }),
  billingItems: many(billingItems),
  transactions: many(inventoryTransactions),
}));

export const billsRelations = relations(bills, ({ one, many }) => ({
  creator: one(users, {
    fields: [bills.createdBy],
    references: [users.id],
  }),
  items: many(billingItems),
}));

export const billingItemsRelations = relations(billingItems, ({ one }) => ({
  bill: one(bills, {
    fields: [billingItems.billId],
    references: [bills.id],
  }),
  medicine: one(medicines, {
    fields: [billingItems.medicineId],
    references: [medicines.id],
  }),
}));

export const purchasesRelations = relations(purchases, ({ one, many }) => ({
  creator: one(users, {
    fields: [purchases.createdBy],
    references: [users.id],
  }),
  items: many(purchaseItems),
}));

export const purchaseItemsRelations = relations(purchaseItems, ({ one }) => ({
  purchase: one(purchases, {
    fields: [purchaseItems.purchaseId],
    references: [purchases.id],
  }),
  medicine: one(medicines, {
    fields: [purchaseItems.medicineId],
    references: [medicines.id],
  })
}));

export const inventoryTransactionsRelations = relations(inventoryTransactions, ({ one }) => ({
  medicine: one(medicines, {
    fields: [inventoryTransactions.medicineId],
    references: [medicines.id],
  }),
  user: one(users, {
    fields: [inventoryTransactions.performedBy],
    references: [users.id],
  }),
}));

export const attendanceRelations = relations(attendance, ({ one }) => ({
  user: one(users, {
    fields: [attendance.userId],
    references: [users.id],
  }),
}));

export const activityLogsRelations = relations(activityLogs, ({ one }) => ({
  user: one(users, {
    fields: [activityLogs.userId],
    references: [users.id],
  }),
}));

export const reportsRelations = relations(reports, ({ one }) => ({
  user: one(users, {
    fields: [reports.generatedBy],
    references: [users.id],
  }),
}));
