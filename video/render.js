const path = require('path');
const puppeteer = require('puppeteer-core');
(async () => {
  const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new',
    args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars'] });
  const p = await b.newPage();
  await p.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
  for (let n = 1; n <= 12; n++) {
    const url = 'file://' + path.join(__dirname, 'scene.html') + '?n=' + n;
    await p.goto(url, { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 220));
    await p.screenshot({ path: path.join(__dirname, 'frames', 's' + String(n).padStart(2, '0') + '.png') });
    console.log('frame', n);
  }
  await b.close();
})();
