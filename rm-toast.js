const fs = require('fs');
const path = 'C:\\Users\\gnare\\Downloads\\wedinvt\\src\\app\\editor\\[templateId]\\EditorPage.tsx';
let content = fs.readFileSync(path, 'utf8');

// The string to remove:
//       {/* ── PREMIUM UNLOCK TOAST ── */}
// ... up to the next brace closing the JSX block.
// Let's use a regex to remove it entirely
content = content.replace(/\{\/\* ── PREMIUM UNLOCK TOAST ── \*\/\}[\s\S]*?\)\}/, '');

fs.writeFileSync(path, content);
console.log('Removed toast block');
