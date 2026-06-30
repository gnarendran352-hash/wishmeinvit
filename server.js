const path = require('path');
const fs = require('fs');

const standaloneDir = path.join(__dirname, '.next', 'standalone');

if (fs.existsSync(standaloneDir)) {
  console.log('Starting Next.js Standalone server...');
  process.chdir(standaloneDir);
  require(path.join(standaloneDir, 'server.js'));
} else {
  console.log('Standalone directory not found. Starting standard production Next.js server...');
  const { createServer } = require('http');
  const { parse } = require('url');
  const next = require('next');

  // STRICTLY FORCE PRODUCTION MODE.
  // If dev is true, Hostinger will crash due to Out of Memory.
  const dev = false; 
  const port = process.env.PORT || 3000;
  
  const app = next({ dev, dir: __dirname });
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
