const fs = require('fs');
let content = fs.readFileSync('src/components/LoginForm.tsx', 'utf8');

content = content.replace(`if (!userId.trim() || !password.trim() || (portal === 'staff' && !role)) {
      setError(data.error || "Invalid User ID or Password.");
      return;
    }`, `if (!userId.trim() || !password.trim() || (portal === 'staff' && !role)) {
      setError("Invalid User ID or Password.");
      return;
    }`);

content = content.replace(`    } catch (err) {
      
      setError(data.error || "Invalid User ID or Password.");
    }`, `    } catch (err) {
      setError("Invalid User ID or Password.");
    }`);

content = content.replace(`    if (!rememberMe) {
      setError("Please select Remember My Device");
      return;
    }`, `    if (!rememberMe) {
      // Optional remember me
    }`);

fs.writeFileSync('src/components/LoginForm.tsx', content, 'utf8');
