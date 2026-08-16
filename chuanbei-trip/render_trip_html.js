const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1480, height: 2200 } });

  const htmlPath = 'file:///' + path.join(__dirname, '川北五日游.html').replace(/\\/g, '/');
  await page.goto(htmlPath, { waitUntil: 'networkidle' });

  // Get the poster element and screenshot it
  const poster = await page.$('.poster');
  if (poster) {
    await poster.screenshot({
      path: path.join(__dirname, '川北五日游.png'),
      type: 'png',
    });
    console.log('DONE: 川北五日游.png');
  } else {
    // Fallback: full page
    await page.screenshot({ path: path.join(__dirname, '川北五日游.png'), type: 'png', fullPage: true });
    console.log('DONE (fullpage): 川北五日游.png');
  }

  await browser.close();
})();
