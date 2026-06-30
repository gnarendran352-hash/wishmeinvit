const fs = require('fs');
const path = require('path');

function copyRecursiveSync(src, dest) {
  const exists = fs.existsSync(src);
  const stats = exists && fs.statSync(src);
  const isDirectory = exists && stats.isDirectory();
  if (isDirectory) {
    if (!fs.existsSync(dest)) {
      fs.mkdirSync(dest, { recursive: true });
    }
    fs.readdirSync(src).forEach(childItemName => {
      copyRecursiveSync(path.join(src, childItemName), path.join(dest, childItemName));
    });
  } else if (exists) {
    fs.copyFileSync(src, dest);
  }
}

const publicDir = path.join(__dirname, '..', 'public');
const nextStaticDir = path.join(__dirname, '..', '.next', 'static');
const standalonePublicDir = path.join(__dirname, '..', '.next', 'standalone', 'public');
const standaloneNextStaticDir = path.join(__dirname, '..', '.next', 'standalone', '.next', 'static');

console.log('--- Setting up standalone output for Hostinger ---');
if (fs.existsSync(publicDir)) {
  console.log('Copying public folder...');
  copyRecursiveSync(publicDir, standalonePublicDir);
}
if (fs.existsSync(nextStaticDir)) {
  console.log('Copying .next/static folder...');
  copyRecursiveSync(nextStaticDir, standaloneNextStaticDir);
}
console.log('Standalone setup complete!');
