const path = require('path');
const fs = require('fs');

const standaloneDir = path.join(__dirname, '.next', 'standalone');

if (fs.existsSync(standaloneDir)) {
  // Production: Run the highly optimized standalone Next.js server
  console.log('Starting Next.js Standalone server...');
  process.chdir(standaloneDir);
  
  // Do NOT force HOSTNAME. Phusion Passenger / Hostinger handles routing.
  // Forcing 0.0.0.0 can crash Node.js if Passenger uses a Unix Socket.
  
  require(path.join(standaloneDir, 'server.js'));
} else {
  // Fallback for local development if standalone hasn't been built
  console.log('Standalone directory not found. Starting default Next.js server...');
  const { createServer } = require('http');
  const { parse } = require('url');
  const next = require('next');

  const dev = process.env.NODE_ENV !== 'production';
  // If PORT is a Unix socket (string), we shouldn't pass a hostname.
  const port = process.env.PORT || 3000;
  
  const app = next({ dev });
  const handle = app.getRequestHandler();

  app.prepare().then(() => {
    const server = createServer(async (req, res) => {
      try {
        const parsedUrl = parse(req.url, true);
        await handle(req, res, parsedUrl);
      } catch (err) {
        console.error('Error occurred handling', req.url, err);
        res.statusCode = 500;
        res.end('Internal Server Error');
      }
    });

    server.once('error', (err) => {
      console.error(err);
      process.exit(1);
    });

    server.listen(port, () => {
      console.log(`> Ready on port/socket ${port}`);
    });
  });
}
