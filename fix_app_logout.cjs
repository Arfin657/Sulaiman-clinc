const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf8');

content = content.replace(`<AdminPortal theme={theme} isLoginMode={false} />`, `<AdminPortal theme={theme} isLoginMode={false} onLogoutSuccess={() => setCurrentPath('/admin-login')} />`);

fs.writeFileSync('src/App.tsx', content, 'utf8');
