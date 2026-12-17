const fs = require('fs');
const path = require('path');

function walk(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      walk(fullPath);
    } else if (file.endsWith('.map')) {
      const data = fs.readFileSync(fullPath, 'utf8');
      if (data.includes('EditorPage.tsx')) {
        const parsed = JSON.parse(data);
        if (parsed.sourcesContent && parsed.sources) {
          for (let i = 0; i < parsed.sources.length; i++) {
            if (parsed.sources[i].includes('EditorPage.tsx')) {
              fs.writeFileSync('C:\\Users\\gnare\\Downloads\\wedinvt\\recovered.tsx', parsed.sourcesContent[i]);
              console.log('Successfully recovered from:', fullPath);
              return;
            }
          }
        }
      }
    }
  }
}

walk('C:\\Users\\gnare\\Downloads\\wedinvt\\.next');
