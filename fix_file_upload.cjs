const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const validateImage = `
      // File upload validation
      if (logoData && !logoData.startsWith("data:image/")) {
         return res.status(400).json({ error: "Invalid file type. Only image uploads are allowed." });
      }
      if (logoData && logoData.length > 5 * 1024 * 1024) { // 5MB limit
         return res.status(400).json({ error: "File size too large. Maximum 5MB allowed." });
      }
`;

code = code.replace(
  'const { logoName, logoData } = req.body;',
  'const { logoName, logoData } = req.body;' + validateImage
);

const validateProfileImage = `
      // File upload validation
      if (profilePhoto && !profilePhoto.startsWith("data:image/") && !profilePhoto.startsWith("http")) {
         return res.status(400).json({ error: "Invalid file type. Only image uploads are allowed." });
      }
      if (profilePhoto && profilePhoto.length > 2 * 1024 * 1024 && !profilePhoto.startsWith("http")) { // 2MB limit
         return res.status(400).json({ error: "File size too large. Maximum 2MB allowed." });
      }
`;

code = code.replace(
  'const { id, fullName, age, mobileNumber, email, profilePhoto } = req.body;',
  'const { id, fullName, age, mobileNumber, email, profilePhoto } = req.body;' + validateProfileImage
);

fs.writeFileSync('server.ts', code);
console.log("File upload validation added");
