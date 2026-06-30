const fs = require('fs');
const path = require('path');

const publicNextDir = path.join(__dirname, '..', 'public', '_next');

console.log('--- Hostinger Pre-Build Cleanup ---');
if (fs.existsSync(publicNextDir)) {
  console.log(`Cleaning up old public/_next directory to prevent Next.js build conflict...`);
  fs.rmSync(publicNextDir, { recursive: true, force: true });
  console.log('Successfully cleaned up public/_next');
} else {
  console.log('No public/_next directory found. Safe to proceed with build.');
}
