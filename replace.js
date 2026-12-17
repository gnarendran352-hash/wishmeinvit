const fs = require('fs');

const path = 'C:\\Users\\gnare\\Downloads\\wedinvt\\src\\app\\editor\\[templateId]\\EditorPage.tsx';
let lines = fs.readFileSync(path, 'utf8').split('\n');

// Find the line that says: "/* User: Share button + premium badge */"
let startIdx = -1;
let endIdx = -1;
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('User: Share button + premium badge')) {
    startIdx = i + 1; // start replacing at <div className="flex items-center gap-2">
  }
  if (startIdx !== -1 && i > startIdx && lines[i].includes('<button onClick={() => handleSaveAndShare()}')) {
    endIdx = i; // stop before the button
    break;
  }
}

if (startIdx !== -1 && endIdx !== -1) {
  const newContent = [
    '          <div className="flex items-center gap-2">',
    '            {isPremiumTemplate && <PremiumBadge />}'
  ];
  lines.splice(startIdx, endIdx - startIdx, ...newContent);
  fs.writeFileSync(path, lines.join('\n'));
  console.log('Successfully replaced PremiumBadge code!');
} else {
  console.log('Could not find start or end index!', startIdx, endIdx);
}
