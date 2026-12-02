const fs = require('fs');
let code = fs.readFileSync('src/views/AdminPortal.tsx', 'utf-8');
code = code.replace(`    if (!rememberDevice) {\n      // Optional remember device\n    }`, `    if (!rememberDevice) {\n      setError("Please select Remember My Device");\n      return;\n    }`);
fs.writeFileSync('src/views/AdminPortal.tsx', code);
