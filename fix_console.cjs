const fs = require('fs');
let code = fs.readFileSync('src/main.tsx', 'utf-8');
if (!code.includes('const originalConsoleError')) {
  code = code.replace(`const originalAlert = window.alert;`, `const originalConsoleError = console.error;
  console.error = (...args) => {
    const msg = args.map(a => String(a).toLowerCase()).join(' ');
    if (
      msg.includes('websocket') || 
      msg.includes('vite') || 
      msg.includes('sandbox') || 
      msg.includes('closed without opened') ||
      msg.includes('unhandled rejection') ||
      msg.includes('server connection lost')
    ) {
      return; // Suppress Vite HMR websocket errors
    }
    originalConsoleError.apply(console, args);
  };
  const originalAlert = window.alert;`);
  fs.writeFileSync('src/main.tsx', code);
}
