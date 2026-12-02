const fs = require('fs');
let content = fs.readFileSync('src/views/AdminPortal.tsx', 'utf8');

content = content.replace(`      } else {
        setError("Invalid User ID or Password.");
      }`, `      } else {
        setError(data.error || "Invalid User ID or Password.");
      }`);

fs.writeFileSync('src/views/AdminPortal.tsx', content, 'utf8');
