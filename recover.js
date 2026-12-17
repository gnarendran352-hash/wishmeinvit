const fs = require('fs');

const logPath = 'C:\\Users\\gnare\\.gemini\\antigravity\\brain\\8659e503-55a9-4899-ac43-ba37faa5ba9e\\.system_generated\\logs\\transcript_full.jsonl';
const lines = fs.readFileSync(logPath, 'utf8').split('\n');

for (const line of lines) {
  if (!line.trim()) continue;
  try {
    const data = JSON.parse(line);
    // The diff is in the tool response output
    if (data.type === 'TOOL_RESPONSE' || data.content?.includes('[diff_block_start]')) {
      const content = data.content || JSON.stringify(data);
      if (content.includes('Right Properties Panel')) {
        const match = content.match(/\[diff_block_start\]([\s\S]*?)\[diff_block_end\]/);
        if (match) {
          const diff = match[1];
          const diffLines = diff.split(/(?:\\r\\n|\\n|\n)/);
          
          let deletedContent = [];
          let capturing = false;

          for (const dl of diffLines) {
            let cleanDl = dl.replace(/\\r/g, '').replace(/\\n/g, '');
            if (cleanDl.includes('Right Properties Panel')) capturing = true;
            if (cleanDl.startsWith('@@')) continue;
            if (cleanDl.startsWith('-')) {
              deletedContent.push(cleanDl.substring(1).replace(/^\s?/, '')); // remove - and optional space
            }
          }
          
          fs.writeFileSync('C:\\Users\\gnare\\Downloads\\wedinvt\\recovered.tsx', deletedContent.join('\n'));
          console.log('Recovered deleted content to recovered.tsx');
          break;
        }
      }
    }
  } catch (e) {
    // ignore parse errors
  }
}
