const fs = require('fs');
let pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
pkg.scripts.build = 'node fix-vite.cjs && ' + pkg.scripts.build.replace('node fix-vite.cjs && ', '');
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2));
