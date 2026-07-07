const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

// Replace ANY import statement inside functions
code = code.replace(/import cron from "node-cron";/g, '');
code = code.replace(/import fs from "fs";/g, '');

code = 'import cron from "node-cron";\nimport fs from "fs";\n' + code;

fs.writeFileSync('server.ts', code);
console.log("Fixed imports again");
