const fs = require('fs');
const path = require('path');

function walk(dir) {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory() && f !== 'node_modules' && f !== '.next') {
      walk(p);
    } else if (f.endsWith('.ts') || f.endsWith('.tsx')) {
      const lines = fs.readFileSync(p, 'utf8').split('\n');
      lines.forEach((line, i) => {
        // look for backslash followed by backtick: \`
        if (line.includes('\\\`')) {
          console.log(`${p}:${i+1}: ${line.trim()}`);
        }
      });
    }
  }
}

walk('src');
