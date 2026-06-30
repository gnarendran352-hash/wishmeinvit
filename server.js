const path = require('path');
const fs = require('fs');

const standaloneDir = path.join(__dirname, '.next', 'standalone');

if (fs.existsSync(standaloneDir)) {
  // Production: Run the highly optimized standalone Next.js server
  console.log('Starting Next.js Standalone server...');
  process.chdir(standaloneDir);
  // Ensure the port is correctly set for Hostinger
  process.env.PORT = process.env.PORT || 3000;
  process.env.HOSTNAME = '0.0.0.0';
  require(path.join(standaloneDir, 'server.js'));
} else {
  // Fallback for local development if standalone hasn't been built
  console.log('Standalone directory not found. Starting default Next.js server...');
  const { createServer } = require('http');
  const { parse } = require('url');
  const next = require('next');

  const dev = process.env.NODE_ENV !== 'production';
  const hostname = '0.0.0.0';
  const port = process.env.PORT || 3000;

  const app = next({ dev, hostname, port });
  const handle = app.getRequestHandler();

  app.prepare().then(() => {
    createServer(async (req, res) => {
      try {
        const parsedUrl = parse(req.url, true);
        await handle(req, res, parsedUrl);
      } catch (err) {
        console.error('Error occurred handling', req.url, err);
        res.statusCode = 500;
        res.end('Internal Server Error');
      }
    })
      .once('error', (err) => {
        console.error(err);
        process.exit(1);
      })
      .listen(port, hostname, () => {
        console.log(`> Ready on http://${hostname}:${port}`);
      });
  });
}
