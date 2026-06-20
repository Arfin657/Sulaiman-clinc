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
export const paymentMethodEnum = pgEnum('payment_method', ['Cash', 'UPI']);
export const reportTypeEnum = pgEnum('report_type', ['Daily', 'Weekly', 'Monthly', 'Yearly']);
export const transactionTypeEnum = pgEnum('transaction_type', ['Add', 'Edit', 'Sale', 'Delete']);
export const attendanceStatusEnum = pgEnum('attendance_status', ['Present', 'Absent']);

// 1. Users Table
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').unique(), // Firebase Auth UID (added for cloudsql compatibility)
  role: roleEnum('role').notNull(),
  userId: varchar('user_id', { length: 50 }).notNull().unique(), // SULAIMAN007 etc
  passwordHash: text('password_hash').notNull(),
  fullName: varchar('full_name', { length: 255 }),
  mobileNumber: varchar('mobile_number', { length: 15 }),
  age: integer('age'),
  email: text('email'),
  profilePhoto: text('profile_photo'),
  lastLogin: timestamp('last_login'),
  status: statusEnum('status').default('Active').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 2. Medicines Table
export const medicines = pgTable('medicines', {
  id: serial('id').primaryKey(),
  medicineName: varchar('medicine_name', { length: 255 }).notNull(),
  expiryDate: timestamp('expiry_date').notNull(), // standard date
  mrpPrice: numeric('mrp_price', { precision: 10, scale: 2 }).notNull(),
  stockQuantity: integer('stock_quantity').default(0).notNull(),
  createdBy: integer('created_by').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 3. Billing Table
export const bills = pgTable('bills', {
  id: serial('id').primaryKey(),
  billNumber: varchar('bill_number', { length: 50 }).notNull().unique(),
  patientName: varchar('patient_name', { length: 255 }).notNull(),
  mobileNumber: varchar('mobile_number', { length: 15 }),
  doctorName: varchar('doctor_name', { length: 255 }).notNull(),
  totalAmount: numeric('total_amount', { precision: 10, scale: 2 }).notNull(),
  discount: numeric('discount', { precision: 10, scale: 2 }).default('0').notNull(),
  paymentMethod: paymentMethodEnum('payment_method').notNull(),
  createdBy: integer('created_by').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 4. Billing Items Table
export const billingItems = pgTable('billing_items', {
  id: serial('id').primaryKey(),
  billId: integer('bill_id').references(() => bills.id, { onDelete: 'cascade' }).notNull(),
  medicineId: integer('medicine_id').references(() => medicines.id).notNull(),
  medicineName: varchar('medicine_name', { length: 255 }).notNull(),
  quantity: integer('quantity').notNull(),
  unitPrice: numeric('unit_price', { precision: 10, scale: 2 }).notNull(),
  amount: numeric('amount', { precision: 10, scale: 2 }).notNull(),
});

// 5. Inventory Transactions Table
export const inventoryTransactions = pgTable('inventory_transactions', {
  id: serial('id').primaryKey(),
  medicineId: integer('medicine_id').references(() => medicines.id).notNull(),
  transactionType: transactionTypeEnum('transaction_type').notNull(),
  quantity: integer('quantity').notNull(),
  stockBefore: integer('stock_before').notNull(),
  stockAfter: integer('stock_after').notNull(),
  performedBy: integer('performed_by').references(() => users.id),
  transactionDate: timestamp('transaction_date').defaultNow().notNull(),
});

// 6. Attendance Table
export const attendance = pgTable('attendance', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  attendanceDate: timestamp('attendance_date').notNull(),
  loginTime: timestamp('login_time'),
  logoutTime: timestamp('logout_time'),
  status: attendanceStatusEnum('status').notNull(),
});

// 7. Activity Logs Table
export const activityLogs = pgTable('activity_logs', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id),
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
  generatedBy: integer('generated_by').references(() => users.id),
  generatedDate: timestamp('generated_date').defaultNow().notNull(),
  filePath: text('file_path').notNull(),
});

// 9. Settings Table
export const settings = pgTable('settings', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull().unique(),
  theme: varchar('theme', { length: 50 }).default('navy'),
  profilePhoto: text('profile_photo'),
  mobileNumber: varchar('mobile_number', { length: 15 }),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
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
