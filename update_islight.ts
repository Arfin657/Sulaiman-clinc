import { readFileSync, writeFileSync } from 'fs';
import { globSync } from 'glob';

const files = globSync('src/**/*.{ts,tsx}');

for (const file of files) {
  let content = readFileSync(file, 'utf8');
  if (content.includes("isLight = theme === 'light' || theme === 'white'")) {
    content = content.replace(/isLight = theme === 'light' \|\| theme === 'white'/g, "isLight = theme === 'white'");
    writeFileSync(file, content);
  }
  if (content.includes("isLight = adminTheme === 'light' || adminTheme === 'white'")) {
    content = content.replace(/isLight = adminTheme === 'light' \|\| adminTheme === 'white'/g, "isLight = adminTheme === 'white'");
    writeFileSync(file, content);
  }
  if (content.includes("isLight = themeName === 'light' || themeName === 'white'")) {
    content = content.replace(/isLight = themeName === 'light' \|\| themeName === 'white'/g, "isLight = themeName === 'white'");
    writeFileSync(file, content);
  }
}
