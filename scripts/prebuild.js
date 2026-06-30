const fs = require('fs');
const path = require('path');

const rootNextDir = path.join(__dirname, '..', '_next');

console.log('--- Hostinger Pre-Build Cleanup ---');
if (fs.existsSync(rootNextDir)) {
  console.log(`Cleaning up old _next directory in root to prevent caching issues...`);
  fs.rmSync(rootNextDir, { recursive: true, force: true });
  console.log('Successfully cleaned up _next');
} else {
  console.log('No _next directory found in root. Safe to proceed with build.');
}
