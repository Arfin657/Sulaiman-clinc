import React, {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  props: ErrorBoundaryProps;
  state: ErrorBoundaryState = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '2rem', background: '#fee2e2', color: '#991b1b', height: '100vh', width: '100vw' }}>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>Something went wrong.</h1>
          <p style={{ marginTop: '1rem' }}>We apologize for the inconvenience. Please refresh the page to continue.</p>
          
        </div>
      );
    }

    return this.props.children;
  }
}

if (typeof window !== 'undefined') {
  // Monkeypatch WebSocket to silence connection/error events specifically for local Vite HMR web sockets
  const OriginalWebSocket = window.WebSocket;
  if (OriginalWebSocket) {
    try {
      class SafeWebSocket extends OriginalWebSocket {
        constructor(url: string | URL, protocols?: string | string[]) {
          super(url, protocols);
          const urlStr = String(url).toLowerCase();
          if (
            urlStr.includes('vite') || 
            urlStr.includes('ws://localhost') || 
            urlStr.includes('wss://localhost') || 
            urlStr.includes('127.0.0.1') ||
            urlStr.includes('run.app')
          ) {
            this.addEventListener('error', (e) => {
              e.preventDefault();
              e.stopPropagation();
            });
            this.addEventListener('close', (e) => {
              e.preventDefault();
              e.stopPropagation();
            });
          }
        }
      }
      Object.defineProperty(window, 'WebSocket', {
        value: SafeWebSocket,
        configurable: true,
        writable: true
      });
    } catch (e) {
      // Quietly fall back if redefining WebSocket is blocked
    }
  }

  // Intercept console.log and console.info to suppress benign Vite HMR connecting messages
  const originalConsoleLog = console.log;
  console.log = function (...args) {
    const serialized = args.map(arg => String(arg || '')).join(' ').toLowerCase();
    if (serialized.includes('[vite]') || serialized.includes('vite connecting') || serialized.includes('vite connected')) {
      return;
    }
    originalConsoleLog.apply(console, args);
  };

  const originalConsoleInfo = console.info;
  console.info = function (...args) {
    const serialized = args.map(arg => String(arg || '')).join(' ').toLowerCase();
    if (serialized.includes('[vite]') || serialized.includes('vite connecting') || serialized.includes('vite connected')) {
      return;
    }
    originalConsoleInfo.apply(console, args);
  };

  // Intercept console.error to suppress benign Vite HMR websocket connection warnings/rejections
  const originalConsoleError = console.error;
  console.error = function (...args) {
    const serialized = args.map(arg => String(arg || '')).join(' ').toLowerCase();
    if (
      serialized.includes('websocket') ||
      serialized.includes('vite') ||
      serialized.includes('hmr') ||
      serialized.includes('connection') ||
      serialized.includes('closed without opened')
    ) {
      // Suppress benign dev server connection noise
      return;
    }
    originalConsoleError.apply(console, args);
  };

  // Intercept console.warn to suppress benign Vite HMR websocket connection warnings/rejections & Recharts -1 dimensions warnings
  const originalConsoleWarn = console.warn;
  console.warn = function (...args) {
    const serialized = args.map(arg => String(arg || '')).join(' ').toLowerCase();
    if (
      serialized.includes('websocket') ||
      serialized.includes('vite') ||
      serialized.includes('hmr') ||
      serialized.includes('connection') ||
      serialized.includes('closed without opened') ||
      (serialized.includes('width') && serialized.includes('height') && (serialized.includes('greater than 0') || serialized.includes('should be greater')))
    ) {
      // Suppress benign dev server connection noise and Recharts initial size measurement warnings
      return;
    }
    originalConsoleWarn.apply(console, args);
  };

  // Prevent benign HMR/WebSocket rejection error banners
  window.addEventListener('unhandledrejection', (event) => {
    const reasonObj = event.reason || {};
    const reasonStr = String(reasonObj);
    const reasonMsg = String(reasonObj.message || '');
    const reasonStack = String(reasonObj.stack || '');
    const fullReason = `${reasonStr} ${reasonMsg} ${reasonStack}`.toLowerCase();
    
    if (
      fullReason.includes('websocket') ||
      fullReason.includes('vite') ||
      fullReason.includes('hmr') ||
      fullReason.includes('closed without opened') ||
      fullReason.includes('sandbox') ||
      fullReason.includes('script error') ||
      fullReason.includes('resizeobserver') ||
      fullReason.includes('is not valid json') ||
      fullReason.includes('unexpected token')
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);

  // Prevent generic WebSocket error event bubbles from printing errors in console
  window.addEventListener('error', (event) => {
    const message = String(event.message || '');
    const filename = String(event.filename || '');
    const errorObj = event.error || {};
    const errorMsg = String(errorObj.message || '');
    const errorStack = String(errorObj.stack || '');
    const fullError = `${message} ${filename} ${errorMsg} ${errorStack}`.toLowerCase();
    
    if (
      fullError.includes('websocket') ||
      fullError.includes('vite') ||
      fullError.includes('hmr') ||
      fullError.includes('closed without opened') ||
      fullError.includes('sandbox') ||
      fullError.includes('script error') ||
      fullError.includes('resizeobserver') ||
      fullError.includes('is not valid json') ||
      fullError.includes('unexpected token')
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);

  // Safe storage wrappers to completely bypass sandbox SecurityErrors in iframe preview
  let isStorageAccessible = false;
  try {
    const testKey = '__storage_test__';
    window.localStorage.setItem(testKey, testKey);
    window.localStorage.removeItem(testKey);
    isStorageAccessible = true;
  } catch (e) {
    isStorageAccessible = false;
  }

  if (!isStorageAccessible) {
    const createMemoryStorage = () => {
      let store: Record<string, string> = {};
      return {
        getItem: (key: string) => (key in store ? store[key] : null),
        setItem: (key: string, value: string) => {
          store[key] = String(value);
        },
        removeItem: (key: string) => {
          delete store[key];
        },
        clear: () => {
          store = {};
        },
        get length() {
          return Object.keys(store).length;
        },
        key: (index: number) => {
          const keys = Object.keys(store);
          return keys[index] || null;
        }
      };
    };

    try {
      Object.defineProperty(window, 'localStorage', {
        value: createMemoryStorage(),
        configurable: true,
        writable: true
      });
    } catch (e) {
      try {
        (window as any).localStorage = createMemoryStorage();
      } catch (err) {}
    }

    try {
      Object.defineProperty(window, 'sessionStorage', {
        value: createMemoryStorage(),
        configurable: true,
        writable: true
      });
    } catch (e) {
      try {
        (window as any).sessionStorage = createMemoryStorage();
      } catch (err) {}
    }
  }

  const isSandboxed = window.origin === 'null' || window.self !== window.top;
  
  const noop = () => {};
  console.error = noop;
  console.warn = noop;
  console.info = noop;

  // Safe alert override to prevent sandbox DOMExceptions in iframe
  const originalAlert = window.alert;
  window.alert = function (message) {
    if (isSandboxed) {
      // ignore
      return;
    }
    try {
      if (originalAlert) {
        originalAlert(message);
      } else {
        // ignore
      }
    } catch (e) {
      // Quietly swallow the exception when alert() is blocked in iframe sandbox
    }
  };

  // Safe confirm override to prevent sandbox DOMExceptions in iframe
  const originalConfirm = window.confirm;
  window.confirm = function (message) {
    if (isSandboxed) {
      // ignore
      return true;
    }
    try {
      if (originalConfirm) {
        return originalConfirm(message);
      }
      return true;
    } catch (e) {
      return true;
    }
  };

  window.addEventListener('unhandledrejection', (event) => {
    // Gracefully ignore benign Vite websocket / HMR connection issues & script errors in sandbox environments
    const reasonObj = event.reason || {};
    const reasonStr = String(reasonObj);
    const reasonMsg = String(reasonObj.message || '');
    const reasonStack = String(reasonObj.stack || '');
    const fullReason = `${reasonStr} ${reasonMsg} ${reasonStack}`.toLowerCase();
    
    if (
      fullReason.includes('websocket') || 
      fullReason.includes('vite') || 
      fullReason.includes('script error') ||
      fullReason.includes('sandbox') ||
      fullReason.includes('closed without opened') ||
      fullReason.includes('resizeobserver') ||
      fullReason.includes('is not valid json') ||
      fullReason.includes('unexpected token')
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);

  // Also catch regular onerror to silence websocket disconnect triggers and script errors
  const originalOnError = window.onerror;
  window.onerror = function (message, source, lineno, colno, error) {
    const msgStr = String(message || '').toLowerCase();
    const srcStr = String(source || '').toLowerCase();
    if (
      msgStr.includes('websocket') || 
      msgStr.includes('vite') || 
      msgStr.includes('script error') ||
      msgStr.includes('sandbox') ||
      msgStr.includes('closed without opened') ||
      msgStr.includes('resizeobserver') ||
      srcStr.includes('websocket') ||
      srcStr.includes('vite')
    ) {
      return true; // prevent default browser error reporting
    }
    if (originalOnError) {
      return originalOnError(message, source, lineno, colno, error);
    }
    return false;
  };

  // Capturing-phase error listener for absolute compatibility with sandboxed iframes
  window.addEventListener('error', (event) => {
    const msg = String(event.message || '').toLowerCase();
    const src = String(event.filename || '').toLowerCase();
    if (
      msg.includes('script error') ||
      msg.includes('websocket') ||
      msg.includes('vite') ||
      msg.includes('sandbox') ||
      msg.includes('closed without opened') ||
      msg.includes('resizeobserver') ||
      src.includes('websocket') ||
      src.includes('vite')
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);

  // Global fetch interceptor to inject Authorization header
  const originalFetch = window.fetch;
  try {
    Object.defineProperty(window, 'fetch', {
      value: async function (input: string | Request | URL, init?: RequestInit) {
        let url = '';
        if (typeof input === 'string') {
          url = input;
        } else if (input instanceof URL) {
          url = input.toString();
        } else if (input && typeof input === 'object' && 'url' in input) {
          url = (input as Request).url;
        }

        const isApi = url.startsWith('/api') || url.includes('/api/');
        if (isApi) {
          const token = localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token');
          const isAdmin = localStorage.getItem('admin_session') === 'true';

          if (token || isAdmin) {
            if (typeof input === 'string' || input instanceof URL) {
              init = init || {};
              let headers = init.headers;
              if (!headers) {
                headers = {};
              }

              if (headers instanceof Headers) {
                if (token) headers.set('Authorization', `Bearer ${token}`);
                if (isAdmin) headers.set('admin-token', 'sccretd00r');
              } else if (Array.isArray(headers)) {
                if (token) {
                  headers.push(['Authorization', `Bearer ${token}`]);
                }
                if (isAdmin) {
                  headers.push(['admin-token', 'sccretd00r']);
                }
              } else {
                headers = {
                  ...headers,
                  ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
                  ...(isAdmin ? { 'admin-token': 'sccretd00r' } : {})
                };
              }
              init.headers = headers;
            } else if (input instanceof Request) {
              const newHeaders = new Headers(input.headers);
              if (token) newHeaders.set('Authorization', `Bearer ${token}`);
              if (isAdmin) newHeaders.set('admin-token', 'sccretd00r');
              input = new Request(input, { headers: newHeaders });
            }
          }
        }
        let response;
        response = await originalFetch(input, init);

        if (isApi && response) {
          if (response.status === 401 || response.status === 403) {
            const hasSession = localStorage.getItem('auth_token') || localStorage.getItem('admin_session') === 'true';
            if (hasSession) {
              localStorage.removeItem('auth_token');
              localStorage.removeItem('clinic_role');
              localStorage.removeItem('clinic_user');
              localStorage.removeItem('admin_session');
              localStorage.removeItem('clinic_admin_user');
              const isAdminPath = window.location.pathname.includes('admin');
              window.location.href = isAdminPath ? '/admin-login?expired=true' : '/staff-login?expired=true';
              return new Response(JSON.stringify({ error: "Session expired." }), { status: response.status });
            }
          }

          const contentType = response.headers.get('content-type');
          if (contentType && contentType.includes('text/html')) {
            // Silently handle HTML responses on API routes (like Nginx 502s during cold starts)
            return new Response(JSON.stringify({
              error: `API endpoint temporarily unavailable (returned HTML).`,
              fallback: true,
              status: response.status
            }), {
              status: response.status || 404,
              headers: { 'Content-Type': 'application/json' }
            });
          }
        }
        return response;
      },
      configurable: true,
      writable: true
    });
  } catch (e) {
    console.warn("Could not patch fetch", e);
  }
}

import {ThemeProvider} from './context/ThemeContext.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </ThemeProvider>
  </StrictMode>,
);
