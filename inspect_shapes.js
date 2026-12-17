const fs = require('fs');
const JSZip = require('./node_modules/jszip/dist/jszip.js');

const buf = fs.readFileSync('C:/Users/gnare/Downloads/Purple and Gold Illustrated Wedding Invitation.pptx');

JSZip.loadAsync(buf).then(async (zip) => {
  const xml = await zip.file('ppt/slides/slide1.xml').async('string');
  
  // Also get relationships
  const relsXml = await zip.file('ppt/slides/_rels/slide1.xml.rels').async('string');
  const rels = {};
  const relMatches = relsXml.matchAll(/Id="([^"]+)"[^>]+Target="([^"]+)"/g);
  for (const m of relMatches) {
    rels[m[1]] = m[2];
  }

  // Find all p:sp, p:pic, p:grpSp
  // Let's do a simple recursive print or search
  const spRegex = /<(p:sp|p:pic|p:grpSp)\b([\s\S]*?)<\/\1>/g;
  let match;
  let count = 0;
  console.log("Elements in slide1.xml:");
  while ((match = spRegex.exec(xml)) !== null) {
    count++;
    const type = match[1];
    const content = match[2];
    const nameM = content.match(/name="([^"]+)"/);
    const name = nameM ? nameM[1] : 'unknown';
    
    // Check if it has an image blip
    const embedM = content.match(/r:embed="([^"]+)"/);
    const embed = embedM ? embedM[1] : null;
    const imgPath = embed ? rels[embed] : null;

    // Check position
    const offM = content.match(/<a:off\s+x="(-?\d+)"\s+y="(-?\d+)"/);
    const extM = content.match(/<a:ext\s+cx="(\d+)"\s+cy="(\d+)"/);
    const posStr = offM && extM ? `pos: (${offM[1]}, ${offM[2]}) size: (${extM[1]}x${extM[2]})` : 'no xfrm';

    console.log(`${count}. [${type}] name="${name}" embed="${embed}" (${imgPath}) ${posStr}`);
  }
});
