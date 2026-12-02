const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf8');

content = content.replace(`<AdminPortal theme={theme} isLoginMode={true} />`, `<AdminPortal theme={theme} isLoginMode={true} onLoginSuccess={() => setCurrentPath('/admin-dashboard')} />`);

fs.writeFileSync('src/App.tsx', content, 'utf8');
