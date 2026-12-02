const fs = require('fs');
let content = fs.readFileSync('src/views/AdminPortal.tsx', 'utf8');

content = content.replace(`  const [authState, setAuthState] = useState<'login' | 'authenticated'>(
    isLoginMode ? 'login' : 'authenticated'
  );`, `  const [authState, setAuthState] = useState<'login' | 'authenticated'>(
    isLoginMode ? 'login' : 'authenticated'
  );

  useEffect(() => {
    setAuthState(isLoginMode ? 'login' : 'authenticated');
  }, [isLoginMode]);`);

fs.writeFileSync('src/views/AdminPortal.tsx', content, 'utf8');
