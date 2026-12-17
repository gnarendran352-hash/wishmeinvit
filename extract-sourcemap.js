const fs = require('fs');

const mapPath = 'C:\\Users\\gnare\\Downloads\\wedinvt\\.next\\server\\app\\editor\\[templateId]\\page.js.map';
const mapData = JSON.parse(fs.readFileSync(mapPath, 'utf8'));

for (let i = 0; i < mapData.sources.length; i++) {
  if (mapData.sources[i].includes('EditorPage.tsx')) {
    fs.writeFileSync('C:\\Users\\gnare\\Downloads\\wedinvt\\recovered.tsx', mapData.sourcesContent[i]);
    console.log('Successfully recovered EditorPage.tsx from sourcemap!');
    break;
  }
}
