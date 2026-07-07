import * as dotenv from 'dotenv';
dotenv.config();

import { createPool } from './index.ts';
import { db } from './index.ts';
import { users } from './schema.ts';
import bcrypt from 'bcryptjs';

const seedUsers = async () => {
  const adminPassword = await bcrypt.hash('Sulaiman007', 10);
  const doc1Password = await bcrypt.hash('Rajathi456', 10);
  const doc2Password = await bcrypt.hash('Shahul456', 10);
  const docLegacyPassword = await bcrypt.hash('Sahul765', 10);
  const nurse1Password = await bcrypt.hash('Nurse001', 10);
  const nurse2Password = await bcrypt.hash('Nurse002', 10);
  const nurse3Password = await bcrypt.hash('Nurse003', 10);

  const initialUsers = [
    { role: 'Admin' as const, userId: 'SULAIMAN007', passwordHash: adminPassword, fullName: 'System Admin', status: 'Active' as const },
    { role: 'Doctor' as const, userId: 'RAJATHI456', passwordHash: doc1Password, fullName: 'Dr. Rajathi', status: 'Active' as const },
    { role: 'Doctor' as const, userId: 'SHAHUL456', passwordHash: doc2Password, fullName: 'Dr. Shahul', status: 'Active' as const },
    { role: 'Doctor' as const, userId: 'SAHUL765', passwordHash: docLegacyPassword, fullName: 'Dr. Sahul (Legacy)', status: 'Active' as const },
    { role: 'Nurse' as const, userId: 'NURSE001', passwordHash: nurse1Password, fullName: 'Nurse One', status: 'Active' as const },
    { role: 'Nurse' as const, userId: 'NURSE002', passwordHash: nurse2Password, fullName: 'Nurse Two', status: 'Active' as const },
    { role: 'Nurse' as const, userId: 'NURSE003', passwordHash: nurse3Password, fullName: 'Nurse Three', status: 'Active' as const },
  ];

  try {
    for (const user of initialUsers) {
      // Upsert
      await db.insert(users)
        .values(user)
        .onConflictDoNothing({ target: users.userId });
    }
    console.log('Seed data inserted successfully.');
  } catch (error) {
    
  } finally {
    process.exit(0);
  }
};

seedUsers();
