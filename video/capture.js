/* Captures the phone screens used in the demo video, from the real app. */
const path = require('path');
const puppeteer = require('puppeteer-core');
const OUT = path.join(__dirname, 'shots');
const APP = 'file://' + path.join(__dirname, '..', 'app', 'index.html') + '?demo=1';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const browser = await puppeteer.launch({
    executablePath: '/opt/google/chrome/chrome',
    headless: 'new',
    args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });

  async function shot(name) {
    await wait(180);
    await page.screenshot({ path: path.join(OUT, name + '.png') });
    console.log('shot', name);
  }

  async function go(view, id) {
    await page.evaluate((v, i) => window.ShelfLife.go(v, i), view, id);
    await wait(160);
  }

  async function idOf(name) {
    return page.evaluate((n) => {
      const hit = window.ShelfLifeStore.all().filter((it) => it.name.toLowerCase().indexOf(n) !== -1)[0];
      return hit ? hit.id : null;
    }, name);
  }

  await page.goto(APP, { waitUntil: 'load' });
  await wait(300);
  await shot('01-shelf');

  const flush = await idOf('tapenol');
  const plain = await idOf('fevra');
  const needle = await idOf('needles');

  await go('item', flush);
  await shot('02-item-flush');
  await go('item', plain);
  await shot('03-item-takeback');
  await go('item', needle);
  await shot('04-item-sharps');

  await go('return');
  await shot('05-bag');

  await page.evaluate(() => { document.querySelector('[data-act="sheet:slip"]').click(); });
  await wait(320);
  await shot('06-slip');
  await page.evaluate(() => { document.querySelector('[data-act="close"]').click(); });
  await wait(160);

  await go('learn');
  await page.evaluate(() => { document.querySelector('[data-act="learn:flush"]').click(); });
  await wait(200);
  await shot('07-learn-flush');
  await page.evaluate(() => { document.querySelector('[data-act="learn:flush"]').click(); });
  await page.evaluate(() => { document.querySelector('[data-act="learn:order"]').click(); });
  await wait(200);
  await shot('08-learn-order');

  await go('more');
  await shot('09-more');

  await go('edit');
  await page.type('#f-name', 'Telmara 40');
  await page.type('#f-strength', '40 mg');
  await wait(150);
  await shot('10-add');

  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
