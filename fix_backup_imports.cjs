const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

// Replace imports inside startServer
code = code.replace(
  'import cron from "node-cron";\\nimport fs from "fs";\\n',
  ''
);

// Add to top of file
code = code.replace(
  'import express from "express";',
  'import express from "express";\\nimport cron from "node-cron";\\nimport fs from "fs";'
);

fs.writeFileSync('server.ts', code);
console.log("Backup imports fixed");
