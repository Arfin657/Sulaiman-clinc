import * as dotenv from 'dotenv';
dotenv.config();

import { db } from './src/db/index.ts';
import { users } from './src/db/schema.ts';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcryptjs';

const seedUsers = async () => {
  const accounts = [
    { role: 'Admin' as const, userId: 'SULAIMAN007', secret: 'Sulaiman007', fullName: 'Sulaiman Admin' },
    { role: 'Doctor' as const, userId: 'RAJATHI456', secret: 'Rajathi456', fullName: 'Dr. Rajathi' },
    { role: 'Doctor' as const, userId: 'SHAHUL456', secret: 'Shahul456', fullName: 'Dr. Shahul' },
    { role: 'Doctor' as const, userId: 'SAHUL765', secret: 'Sahul765', fullName: 'Dr. Sahul (Legacy)' },
    { role: 'Nurse' as const, userId: 'NURSE001', secret: 'Nurse001', fullName: 'Nurse 1' },
    { role: 'Nurse' as const, userId: 'NURSE002', secret: 'Nurse002', fullName: 'Nurse 2' },
    { role: 'Nurse' as const, userId: 'NURSE003', secret: 'Nurse003', fullName: 'Nurse 3' },
  ];

  try {
    for (const acc of accounts) {
      const hash = await bcrypt.hash(acc.secret, 10);
      
      const existingUser = await db.select().from(users).where(eq(users.userId, acc.userId));
      
      if (existingUser.length > 0) {
        await db.update(users)
          .set({ 
            passwordHash: hash, 
            role: acc.role,
            fullName: acc.fullName
          })
          .where(eq(users.userId, acc.userId));
      } else {
        await db.insert(users).values({
          userId: acc.userId,
          passwordHash: hash,
          role: acc.role,
          fullName: acc.fullName,
          status: 'Active'
        });
      }
      console.log(`Upserted user: ${acc.userId}`);
    }
    console.log('All default users seeded successfully.');
  } catch (error) {
    console.error('Error seeding users:', error);
  } finally {
    process.exit(0);
  }
};

seedUsers();
