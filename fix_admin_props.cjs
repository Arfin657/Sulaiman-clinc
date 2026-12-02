const fs = require('fs');
let content = fs.readFileSync('src/views/AdminPortal.tsx', 'utf8');

content = content.replace(`interface AdminPortalProps {
  theme: Theme; 
  isLoginMode?: boolean;
}`, `interface AdminPortalProps {
  theme: Theme; 
  isLoginMode?: boolean;
  onLoginSuccess?: () => void;
}`);

content = content.replace(`export function AdminPortal({ theme: externalTheme, isLoginMode = false }: AdminPortalProps) {`, `export function AdminPortal({ theme: externalTheme, isLoginMode = false, onLoginSuccess }: AdminPortalProps) {`);

content = content.replace(`        if (rememberDevice) {
           localStorage.setItem('clinic_admin_remember', 'true');
        }
        
        try {
          window.history.pushState(null, '', '/admin-dashboard');
          window.dispatchEvent(new Event('popstate'));
        } catch (e) {
          window.location.href = '/admin-dashboard';
        }`, `        if (rememberDevice) {
           localStorage.setItem('clinic_admin_remember', 'true');
        }
        
        if (onLoginSuccess) {
          onLoginSuccess();
        } else {
          try {
            window.history.pushState(null, '', '/admin-dashboard');
            window.dispatchEvent(new Event('popstate'));
          } catch (e) {
            window.location.href = '/admin-dashboard';
          }
        }`);

fs.writeFileSync('src/views/AdminPortal.tsx', content, 'utf8');
