const fs = require('fs');
const path = require('path');

function replaceInFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let original = content;

  // Replace page backgrounds in App.tsx
  if (filePath.endsWith('App.tsx')) {
    content = content.replace(/bg-slate-50 text-slate-900/g, 'bg-page-bg text-page-text');
    content = content.replace(/bg-slate-950 text-white/g, 'bg-page-bg text-page-text');
    content = content.replace(/bg-slate-950/g, 'bg-page-bg');
  }

  // Replace cards
  // We look for patterns like isLight ? "bg-white/60 border-white/80..." : "bg-white/5 border-white/10..."
  // And replace them with "bg-card-bg border-card-border text-page-text"
  
  // But wait, it's easier to just do targeted regex or just keep the isLight but change the classes inside.
  
  fs.writeFileSync(filePath, content);
}
