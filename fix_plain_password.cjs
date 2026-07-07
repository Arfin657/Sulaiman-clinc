const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

// Remove plainPassword from all insert/updates
code = code.replace(/plainPassword:\s*newPassword,/g, '');
code = code.replace(/plainPassword:\s*originalPassword,/g, '');

fs.writeFileSync('server.ts', code);
console.log("plainPassword removed from server.ts");
