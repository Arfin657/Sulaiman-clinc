const fs = require('fs');
let content = fs.readFileSync('src/views/AdminPortal.tsx', 'utf8');

content = content.replace(`body: JSON.stringify({ userId: adminUsername, password: adminPassword, portal: 'admin', selectedRole: 'Admin' })`, `body: JSON.stringify({ userId: adminUsername.trim(), password: adminPassword, portal: 'admin', selectedRole: 'Admin' })`);

fs.writeFileSync('src/views/AdminPortal.tsx', content, 'utf8');
