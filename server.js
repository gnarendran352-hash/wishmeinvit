const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');
const fs = require('fs');
const path = require('path');

// Determine if we are running the standalone build or standard build
const isStandalone = fs.existsSync(path.join(__dirname, '.next', 'standalone'));
const nextDir = isStandalone 
  ? path.join(__dirname, '.next', 'standalone', '.next') 
  : path.join(__dirname, '.next');

// Initialize Next.js app
const dev = false; // Strictly enforce production
const app = next({ dev, dir: isStandalone ? path.join(__dirname, '.next', 'standalone') : __dirname });
const handle = app.getRequestHandler();

const mimeTypes = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.wav': 'audio/wav',
  '.mp4': 'video/mp4',
  '.woff': 'application/font-woff',
  '.woff2': 'font/woff2',
  '.ttf': 'application/font-ttf',
  '.eot': 'application/vnd.ms-fontobject',
  '.otf': 'application/font-otf',
  '.wasm': 'application/wasm',
  '.ico': 'image/x-icon'
};

app.prepare().then(() => {
  const port = process.env.PORT || 3000;

  const server = createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url, true);
      const { pathname } = parsedUrl;

      // 1. FAST-PATH: Manually serve static files to prevent Next.js OOM crashes
      // Hostinger containers crash when Next.js router handles concurrent static file requests.
      if (pathname.startsWith('/_next/static/')) {
        // Map /_next/static to the physical .next/static folder
        const filePath = path.join(nextDir, 'static', pathname.replace('/_next/static/', ''));
        
        if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
          const extname = String(path.extname(filePath)).toLowerCase();
          const contentType = mimeTypes[extname] || 'application/octet-stream';
          
          res.setHeader('Content-Type', contentType);
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          
          const readStream = fs.createReadStream(filePath);
          readStream.pipe(res);
          return; // Stop here, do not pass to Next.js
        }
      }

      // 2. FAST-PATH: Manually serve public files (favicon.ico, icon.png, etc)
      const publicPath = isStandalone 
        ? path.join(__dirname, '.next', 'standalone', 'public', pathname)
        : path.join(__dirname, 'public', pathname);
        
      if (pathname !== '/' && fs.existsSync(publicPath) && fs.statSync(publicPath).isFile()) {
        const extname = String(path.extname(publicPath)).toLowerCase();
        const contentType = mimeTypes[extname] || 'application/octet-stream';
        
        res.setHeader('Content-Type', contentType);
        res.setHeader('Cache-Control', 'public, max-age=3600, must-revalidate');
        
        const readStream = fs.createReadStream(publicPath);
        readStream.pipe(res);
        return;
      }

      // 3. Fallback: Let Next.js handle all dynamic HTML routes and API endpoints
      await handle(req, res, parsedUrl);
      
    } catch (err) {
      console.error('Error occurred handling', req.url, err);
      res.statusCode = 500;
      res.end('Internal Server Error');
    }
  });

  server.once('error', (err) => {
    console.error('Server error:', err);
    process.exit(1);
  });

  server.listen(port, () => {
    console.log(`> Custom Next.js server ready on port/socket ${port}`);
  });
});
