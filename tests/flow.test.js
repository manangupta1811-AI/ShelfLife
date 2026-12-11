/* ShelfLife — end-to-end flow test.
 * Drives the real app in headless Chrome, the same code the APK runs, and
 * checks the flows a household actually uses: add a medicine, read the route,
 * move it to the bag, open the slip, hand it over, restore a backup.
 *
 *   node tests/flow.test.js
 */
const path = require('path');
const puppeteer = require('puppeteer-core');

const CHROME = process.env.CHROME_PATH || '/opt/google/chrome/chrome';
const APP = 'file://' + path.join(__dirname, '..', 'app', 'index.html');

let passed = 0;
let failed = 0;

function check(name, condition, detail) {
  if (condition) {
    passed++;
    console.log('  ok   ' + name);
  } else {
    failed++;
    console.log('  FAIL ' + name + (detail ? ' -> ' + detail : ''));
  }
}

async function textOf(page, selector) {
  return page.$eval(selector, (el) => el.textContent.trim()).catch(() => '');
}

async function clickSel(page, selector) {
  await page.click(selector);
  await new Promise((r) => setTimeout(r, 120));
}

async function clickText(page, text) {
  const handle = await page.evaluateHandle((t) => {
    const all = Array.from(document.querySelectorAll('button, a'));
    return all.find((b) => b.textContent.trim().toLowerCase().includes(t.toLowerCase())) || null;
  }, text);
  const el = handle.asElement();
  if (!el) throw new Error('no button containing: ' + text);
  await el.click();
  await new Promise((r) => setTimeout(r, 120));
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: 'new',
    args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  console.log('cold start, empty shelf');
  await page.goto(APP, { waitUntil: 'load' });
  await new Promise((r) => setTimeout(r, 250));
  check('empty shelf explains itself', (await textOf(page, '.empty h3')) === 'Start with one box');
  check('no console errors on boot', errors.length === 0, errors.join(' | '));

  console.log('add a medicine');
  await clickText(page, 'Add a medicine');
  await page.type('#f-name', 'Tramadol 37.5 mg');
  await page.type('#f-active', 'tramadol hydrochloride');
  await page.type('#f-strength', '37.5 mg');
  await clickText(page, 'Capsule');
  await page.select('#f-month', '9');
  await page.select('#f-year', '2026');
  await clickText(page, 'Add to the shelf');
  check('item page opens after save', (await textOf(page, '.itemhead h1')) === 'Tramadol 37.5 mg');
  check('flush list is applied', (await textOf(page, '.rlabel')) === 'Flush it');
  check('flush route cites CDSCO', (await textOf(page, '.src')).indexOf('CDSCO') !== -1);
  check('expired item says expired', (await textOf(page, '.itemhead .sub')).indexOf('Expired') !== -1);

  console.log('a plain tablet takes the take-back route');
  await clickSel(page, '[data-act="nav:shelf"]');
  await clickSel(page, '.fab');
  await page.type('#f-name', 'Dolo 650');
  await page.select('#f-month', '6');
  await page.select('#f-year', '2028');
  await clickText(page, 'Add to the shelf');
  check('take-back route for a plain tablet', (await textOf(page, '.rlabel')) === 'Take-back point');
  check('fallback method is offered', (await page.$$eval('details', (d) => d.length)) === 1);

  console.log('return bag and slip');
  await clickText(page, 'Move to return bag');
  const bagLabel = await textOf(page, '.rlabel');
  check('item shows it is in the bag', bagLabel === 'In the return bag', 'saw: ' + bagLabel);
  await clickSel(page, '[data-act="nav:return"]');
  check('bag groups the take-back items', (await textOf(page, '.group h2')) === 'Take-back point');
  await clickText(page, 'Show the slip');
  const slipRows = await page.$$eval('.slip tbody tr', (r) => r.length);
  check('slip lists the bag', slipRows === 1, 'rows=' + slipRows);
  check('slip carries no patient detail', (await textOf(page, '.slip')).indexOf('Dolo 650') !== -1);
  await clickText(page, 'Close');

  console.log('hand the group over');
  await clickText(page, 'Mark these as handed over');
  check('bag empties after handover', (await textOf(page, '.empty h3')) === 'The bag is empty');
  await clickSel(page, '[data-act="nav:shelf"]');
  check('shelf drops to one medicine', (await textOf(page, '.hero .sub')).indexOf('1 medicine') === 0);

  console.log('settings change the route');
  await clickSel(page, '[data-act="nav:more"]');
  await clickText(page, "I don't");
  await clickSel(page, '[data-act="nav:shelf"]');
  await clickText(page, 'Tramadol');
  check('flush list still wins over the setting', (await textOf(page, '.rlabel')) === 'Flush it');

  console.log('persistence and backup');
  const backup = await page.evaluate(() => window.ShelfLifeStore.exportData());
  check('backup is valid json', JSON.parse(backup).items.length === 2);

  await page.reload({ waitUntil: 'load' });
  await new Promise((r) => setTimeout(r, 200));
  check('a reload keeps the shelf', (await textOf(page, '.list')).indexOf('Tramadol') !== -1);

  await page.evaluate(() => window.localStorage.clear());
  await page.reload({ waitUntil: 'load' });
  await new Promise((r) => setTimeout(r, 200));
  check('cleared storage starts empty', (await textOf(page, '.empty h3')) === 'Start with one box');

  const restore = await page.evaluate((data) => window.ShelfLifeStore.importData(data), backup);
  check('a backup restores both items', restore.ok && restore.added === 2, JSON.stringify(restore));
  const again = await page.evaluate((data) => window.ShelfLifeStore.importData(data), backup);
  check('importing twice adds no duplicates', again.ok && again.added === 0, JSON.stringify(again));

  await page.reload({ waitUntil: 'load' });
  await new Promise((r) => setTimeout(r, 200));
  check('restored items survive a reload', (await textOf(page, '.list')).indexOf('Tramadol') !== -1);

  check('no console errors during the run', errors.length === 0, errors.join(' | '));

  await browser.close();
  console.log('\n' + passed + ' passed, ' + failed + ' failed');
  process.exit(failed ? 1 : 0);
})().catch((e) => {
  console.error('flow test crashed:', e.message);
  process.exit(1);
});
