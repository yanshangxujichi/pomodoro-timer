const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1480, height: 2200 } });

  const htmlPath = 'file:///' + path.join(__dirname, '赌博界限速查.html').replace(/\\/g, '/');
  await page.goto(htmlPath, { waitUntil: 'networkidle' });

  const poster = await page.$('.poster');
  if (poster) {
    await poster.screenshot({
      path: path.join(__dirname, '赌博界限速查.png'),
      type: 'png',
    });
    console.log('DONE: 赌博界限速查.png');
  } else {
    await page.screenshot({ path: path.join(__dirname, '赌博界限速查.png'), type: 'png', fullPage: true });
    console.log('DONE (fullpage): 赌博界限速查.png');
  }

  await browser.close();
})();
