const fs = require('fs');
let code = fs.readFileSync('src/components/LoginForm.tsx', 'utf-8');
code = code.replace(`    if (!rememberMe) {\n      // Optional remember me\n    }`, `    if (!rememberMe) {\n      setError("Please select Remember My Device");\n      return;\n    }`);
fs.writeFileSync('src/components/LoginForm.tsx', code);
