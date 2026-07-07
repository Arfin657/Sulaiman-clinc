const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

code = code.replace(
  'const app = express();',
  'const app = express();\n  app.set("trust proxy", 1); // Trust first proxy for rate limiting behind reverse proxy'
);

fs.writeFileSync('server.ts', code);
console.log("trust proxy set");
