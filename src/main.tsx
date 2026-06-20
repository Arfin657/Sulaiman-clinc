import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (event) => {
    // Gracefully ignore benign Vite websocket / HMR connection issues in sandbox environments
    const msg = event.reason?.message || String(event.reason);
    if (msg && (msg.includes('WebSocket') || msg.includes('vite') || msg.includes('websocket'))) {
      event.preventDefault();
      event.stopPropagation();
    }
  });

  // Also catch regular onerror to silence websocket disconnect triggers
  const originalOnError = window.onerror;
  window.onerror = function (message, source, lineno, colno, error) {
    const msgStr = String(message);
    if (msgStr.includes('WebSocket') || msgStr.includes('vite') || msgStr.includes('websocket')) {
      return true; // prevent default browser error reporting
    }
    if (originalOnError) {
      return originalOnError(message, source, lineno, colno, error);
    }
    return false;
  };
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
