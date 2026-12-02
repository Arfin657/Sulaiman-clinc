const fs = require('fs');
let content = fs.readFileSync('src/views/AdminPortal.tsx', 'utf8');

content = content.replace(`  onLoginSuccess?: () => void;
}`, `  onLoginSuccess?: () => void;
  onLogoutSuccess?: () => void;
}`);

content = content.replace(`export function AdminPortal({ theme: externalTheme, isLoginMode = false, onLoginSuccess }: AdminPortalProps) {`, `export function AdminPortal({ theme: externalTheme, isLoginMode = false, onLoginSuccess, onLogoutSuccess }: AdminPortalProps) {`);

content = content.replace(`    try {
      window.history.pushState(null, '', '/admin-login');
      window.dispatchEvent(new Event('popstate'));
    } catch (e) {
      window.location.href = '/admin-login';
    }`, `    if (onLogoutSuccess) {
      onLogoutSuccess();
    } else {
      try {
        window.history.pushState(null, '', '/admin-login');
        window.dispatchEvent(new Event('popstate'));
      } catch (e) {
        window.location.href = '/admin-login';
      }
    }`);

fs.writeFileSync('src/views/AdminPortal.tsx', content, 'utf8');
