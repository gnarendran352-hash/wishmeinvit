const fs = require('fs');
const path = require('path');
const JSZip = require('./node_modules/jszip/dist/jszip.js');

const buf = fs.readFileSync('C:/Users/gnare/Downloads/Purple and Gold Illustrated Wedding Invitation.pptx');

JSZip.loadAsync(buf).then(function(zip) {
  return zip.files['ppt/slides/slide1.xml'].async('string');
}).then(function(xml) {
  const pics = xml.match(/<p:pic>/g) || [];
  console.log('p:pic count: ' + pics.length);
  
  const embeds = xml.match(/r:embed="([^"]+)"/g) || [];
  console.log('r:embed refs: ' + JSON.stringify(embeds));
  
  const blips = (xml.match(/blipFill/g) || []).length;
  console.log('blipFill count: ' + blips);
  
  const picIdx = xml.indexOf('<p:pic>');
  if (picIdx >= 0) {
    console.log('First p:pic: ' + xml.slice(picIdx, picIdx + 500));
  } else {
    console.log('No p:pic found!');
    const blipIdx = xml.indexOf('blipFill');
    if (blipIdx >= 0) {
      console.log('blipFill context: ' + xml.slice(Math.max(0, blipIdx - 100), blipIdx + 400));
    }
  }
  
  // Check image sizes in media folder  
  return JSZip.loadAsync(fs.readFileSync('C:/Users/gnare/Downloads/Purple and Gold Illustrated Wedding Invitation.pptx'));
}).then(function(zip) {
  const mediaFiles = Object.keys(zip.files).filter(function(f) { return f.includes('media'); });
  console.log('\nMedia file sizes:');
  const promises = mediaFiles.map(function(f) {
    return zip.files[f].async('uint8array').then(function(bytes) {
      const sizeKB = Math.round(bytes.length / 1024);
      console.log('  ' + f + ': ' + sizeKB + 'KB');
    });
  });
  return Promise.all(promises);
});
