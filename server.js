const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');
const fs = require('fs');
const path = require('path');

// Initialize Next.js app in production mode
const dev = false;
const app = next({ dev, dir: __dirname });
const handle = app.getRequestHandler();

const mimeTypes = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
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
  // Hostinger Passenger passes a Unix Socket path (string) or TCP port (number) to PORT.
  // We MUST use a custom server because `next start` CLI strictly requires a TCP port and crashes on Unix Sockets.
  const port = process.env.PORT || 3000;

  const server = createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url, true);
      const { pathname } = parsedUrl;

      // FAST-PATH: Manually serve static files to prevent Next.js OOM crashes on shared hosting
      if (pathname.startsWith('/_next/static/')) {
        const filePath = path.join(__dirname, '.next', 'static', pathname.replace('/_next/static/', ''));
        if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
          const extname = String(path.extname(filePath)).toLowerCase();
          const contentType = mimeTypes[extname] || 'application/octet-stream';
          res.setHeader('Content-Type', contentType);
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          fs.createReadStream(filePath).pipe(res);
          return;
        }
      }

      // FAST-PATH: Manually serve public files (favicon.ico, icon.png)
      const publicPath = path.join(__dirname, 'public', pathname);
      if (pathname !== '/' && fs.existsSync(publicPath) && fs.statSync(publicPath).isFile()) {
        const extname = String(path.extname(publicPath)).toLowerCase();
        const contentType = mimeTypes[extname] || 'application/octet-stream';
        res.setHeader('Content-Type', contentType);
        res.setHeader('Cache-Control', 'public, max-age=3600, must-revalidate');
        fs.createReadStream(publicPath).pipe(res);
        return;
      }

      // Fallback to Next.js dynamic router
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
