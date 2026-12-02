const fs = require('fs');
let content = fs.readFileSync('src/views/admin/AdminMedicines.tsx', 'utf8');

content = content.replace(/setActiveTab\('all'\);/g, `// setActiveTab('all');`);
content = content.replace(/setActiveTab\('history'\);/g, `// setActiveTab('history');`);

fs.writeFileSync('src/views/admin/AdminMedicines.tsx', content, 'utf8');
