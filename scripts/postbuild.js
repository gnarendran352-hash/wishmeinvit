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

const nextStaticDir = path.join(__dirname, '..', '.next', 'static');
// WE COPY TO PROJECT ROOT _next/static, NOT public/_next/static
const rootNextStaticDir = path.join(__dirname, '..', '_next', 'static');

console.log('--- Hostinger Post-Build Script ---');
if (fs.existsSync(nextStaticDir)) {
  console.log(`Copying .next/static to _next/static in project root...`);
  copyRecursiveSync(nextStaticDir, rootNextStaticDir);
  console.log('Successfully copied static assets to project root for Hostinger deployment.');
} else {
  console.log('.next/static directory not found. Skipping copy.');
}
