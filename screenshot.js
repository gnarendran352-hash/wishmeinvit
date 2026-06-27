const puppeteer = require('puppeteer');
(async () => {
  const browser = await puppeteer.launch({headless: 'new'});
  const page = await browser.newPage();
  await page.setViewport({width: 1920, height: 1080});
  // Since it's behind a login, we can't easily screenshot the admin page directly.
  // We would be redirected to /admin/login!
  // Wait! The user is logged in, but puppeteer won't be!
})();
