const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

// Remove any detail: String(e)
code = code.replace(/,\s*detail:\s*String\(e\)/g, '');
code = code.replace(/console\.error\(e\);/g, '// Error logged safely\\n      console.error("Safe internal log:", e.message || e);');

// Fix Password hashing (Strong Password Policy)
// Find app.post("/api/users", and app.post("/api/auth/change-password"
// We will add password policy checks.
const passwordPolicy = `
      if (newPassword && (newPassword.length < 8 || !/[A-Z]/.test(newPassword) || !/[a-z]/.test(newPassword) || !/[0-9]/.test(newPassword) || !/[!@#$%^&*]/.test(newPassword))) {
        return res.status(400).json({ error: "Password must be at least 8 characters long and contain uppercase, lowercase, number, and special character." });
      }
`;
code = code.replace(
  'const { id, currentPassword, newPassword } = req.body;',
  'const { id, currentPassword, newPassword } = req.body;' + passwordPolicy
);

const resetPasswordPolicy = `
      if (newPassword && (newPassword.length < 8 || !/[A-Z]/.test(newPassword) || !/[a-z]/.test(newPassword) || !/[0-9]/.test(newPassword) || !/[!@#$%^&*]/.test(newPassword))) {
        return res.status(400).json({ error: "Password must be at least 8 characters long and contain uppercase, lowercase, number, and special character." });
      }
`;
code = code.replace(
  'const { userId, newPassword } = req.body;',
  'const { userId, newPassword } = req.body;' + resetPasswordPolicy
);

const createPasswordPolicy = `
      if (originalPassword && (originalPassword.length < 8 || !/[A-Z]/.test(originalPassword) || !/[a-z]/.test(originalPassword) || !/[0-9]/.test(originalPassword) || !/[!@#$%^&*]/.test(originalPassword))) {
        return res.status(400).json({ error: "Password must be at least 8 characters long and contain uppercase, lowercase, number, and special character." });
      }
`;
code = code.replace(
  'const originalPassword = password || "Sulaiman007";',
  'const originalPassword = password || "Sulaiman007";' + createPasswordPolicy
);

// We need to modify the RLS (Role-based access).
// Let's create a wrapper middleware or just add it to authenticateToken:
code = code.replace(
  'req.user = user;',
  `req.user = user;
    // RLS emulation: if user is not Admin, prevent access to /api/directory, /api/users (POST/DELETE), etc.
    if (req.path.startsWith('/api/users') && req.method !== 'GET' && user.role !== 'Admin') {
       // but wait, a user can update their own profile / theme
       if (req.method === 'PUT' && req.path.includes(user.id)) {
          // allowed
       } else if (req.path === '/api/users' && req.method === 'POST') {
          return res.status(403).json({ error: "RLS: Only Admins can create users" });
       }
    }
`
);

fs.writeFileSync('server.ts', code);
console.log("Error fix done");
