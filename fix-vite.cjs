const fs = require('fs');

function patchFile(path) {
  if (fs.existsSync(path)) {
    let content = fs.readFileSync(path, 'utf8');
    content = content.replace(
      /reject\(new Error\("WebSocket closed without opened\."\)\);/g,
      'resolve(); /* Patched by AI Studio to avoid unhandled rejection */'
    );
    fs.writeFileSync(path, content, 'utf8');
    console.log('Patched', path);
  }
}

patchFile('node_modules/vite/dist/client/client.mjs');
patchFile('node_modules/vite/dist/node/module-runner.js');
