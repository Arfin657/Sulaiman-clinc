const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const backupLogic = `
import cron from "node-cron";
import fs from "fs";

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
    const backupPath = path.join(dir, \`backup-\${new Date().toISOString().split('T')[0]}.json\`);
    fs.writeFileSync(backupPath, JSON.stringify(backupData, null, 2));
    console.log("Backup completed:", backupPath);
  } catch (e) {
    console.error("Backup failed", e);
  }
});
`;

code = code.replace(
  'const app = express();',
  backupLogic + '\n  const app = express();'
);

fs.writeFileSync('server.ts', code);
console.log("Backup logic added");
