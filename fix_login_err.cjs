const fs = require('fs');
let content = fs.readFileSync('server.ts', 'utf8');

// replace the error strings in the login endpoint 
content = content.replace(/Failed Login Attempt \(User not found: \$\{userId\}\)\`, req\);\s*return res\.status\(401\)\.json\(\{ error: "Invalid User ID or Password\." \}\);/g, 'Failed Login Attempt (User not found: ${userId})`, req);\n        return res.status(401).json({ error: "User not found." });');

content = content.replace(/Failed Login Attempt \(Incorrect Password: \$\{userId\}\)\`, req\);\s*return res\.status\(401\)\.json\(\{ error: "Invalid User ID or Password\." \}\);/g, 'Failed Login Attempt (Incorrect Password: ${userId})`, req);\n        return res.status(401).json({ error: "Incorrect Password." });');

content = content.replace(/Failed Login Attempt \(Unauthorized Admin Access: \$\{userId\}\)\`, req\);\s*return res\.status\(401\)\.json\(\{ error: "Invalid User ID or Password\." \}\);/g, 'Failed Login Attempt (Unauthorized Admin Access: ${userId})`, req);\n        return res.status(401).json({ error: "Unauthorized Admin Access." });');

content = content.replace(/Failed Login Attempt \(Admin on Staff Portal: \$\{userId\}\)\`, req\);\s*return res\.status\(401\)\.json\(\{ error: "Invalid User ID or Password\." \}\);/g, 'Failed Login Attempt (Admin on Staff Portal: ${userId})`, req);\n        return res.status(401).json({ error: "Admin on Staff Portal." });');

content = content.replace(/Failed Login Attempt \(Role Mismatch on login: \$\{userId\}\)\`, req\);\s*return res\.status\(401\)\.json\(\{ error: "Invalid User ID or Password\." \}\);/g, 'Failed Login Attempt (Role Mismatch on login: ${userId})`, req);\n        return res.status(401).json({ error: "Role Mismatch on login." });');

fs.writeFileSync('server.ts', content, 'utf8');
