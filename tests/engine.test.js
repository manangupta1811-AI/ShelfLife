/* ShelfLife — disposal engine tests.
 * Pure node, no browser:  node tests/engine.test.js
 */
const assert = require('assert');
const D = require('../app/assets/js/data.js');
const E = require('../app/assets/js/engine.js');

let passed = 0;
const fails = [];

function t(name, fn) {
  try {
    fn();
    passed++;
    console.log('  ok   ' + name);
  } catch (e) {
    fails.push(name + ' -> ' + e.message);
    console.log('  FAIL ' + name + ' -> ' + e.message);
  }
}

function item(over) {
  return Object.assign({
    name: '', active: '', form: 'tablet', qty: 1, unit: 'tablets',
    expMonth: 12, expYear: 2027, antibiotic: false, openedOn: null, useWithinDays: null
  }, over || {});
}

console.log('flush list (CDSCO Annexure D)');
t('tapentadol by brand-less name', () => {
  assert.strictEqual(E.plan(item({ name: 'Tapentadol 50 mg' }), {}).route, 'flush');
});
t('salt names in the document match', () => {
  ['Morphine Sulfate 10 mg', 'Oxycodone Hydrochloride 5 mg', 'Buprenorphine 2 mg',
   'Methylphenidate 10 mg', 'Sodium Oxybate 500 mg', 'Meperidine 50 mg']
    .forEach((n) => assert.strictEqual(E.plan(item({ name: n }), {}).route, 'flush', n));
});
t('the Indian name for meperidine also matches', () => {
  assert.strictEqual(E.plan(item({ name: 'Pethidine injection', form: 'tablet' }), {}).route, 'flush');
});
t('hydromorphone is reported as itself, not as morphine', () => {
  const hit = E.matchFlush({ name: 'Hydromorphone HCl' });
  assert.ok(hit && hit.doc.indexOf('Hydromorphone') !== -1, JSON.stringify(hit));
});
t('the active ingredient field is enough on its own', () => {
  assert.strictEqual(E.plan(item({ name: 'Some syrup', form: 'liquid', active: 'tramadol' }), {}).route, 'flush');
});
t('paracetamol is not on the flush list', () => {
  assert.strictEqual(E.plan(item({ name: 'Dolo 650', active: 'paracetamol' }), { takeBack: 'yes' }).route, 'takeback');
});
t('a multivitamin is not on the flush list', () => {
  assert.strictEqual(E.plan(item({ name: 'Zincovit syrup', form: 'liquid' }), { takeBack: 'yes' }).route, 'takeback');
});

console.log('routes that outrank the general case');
t('cytotoxic medicines go to a pharmacist', () => {
  const p = E.plan(item({ name: 'Methotrexate 2.5 mg' }), { takeBack: 'yes' });
  assert.strictEqual(p.route, 'pharmacist');
  assert.ok(p.steps.join(' ').toLowerCase().indexOf('cytotoxic') !== -1);
});
t('a needle is a sharps item even when the name is a flush-list drug', () => {
  assert.strictEqual(E.plan(item({ name: 'Morphine injection', form: 'injection' }), {}).route, 'sharps');
});
t('an inhaler is returned, not binned', () => {
  assert.strictEqual(E.plan(item({ name: 'Asthalin', form: 'inhaler' }), {}).route, 'inhaler');
});
t('an antibiotic is never flushed', () => {
  const p = E.plan(item({ name: 'Augmentin 625', antibiotic: true }), { takeBack: 'yes' });
  assert.strictEqual(p.route, 'takeback');
  assert.ok(p.why.toLowerCase().indexOf('resistant') !== -1);
});
t('an antibiotic with no take-back point is sealed, not poured', () => {
  const p = E.plan(item({ name: 'Augmentin 625', antibiotic: true }), { takeBack: 'no' });
  assert.strictEqual(p.route, 'sealed_bin');
  assert.ok(p.cautions.join(' ').toLowerCase().indexOf('down a drain') !== -1);
});

console.log('take-back settings');
t('no take-back point sends a plain tablet to the sealed bin', () => {
  assert.strictEqual(E.plan(item({ name: 'Dolo 650' }), { takeBack: 'no' }).route, 'sealed_bin');
});
t('"not sure" keeps the take-back route but asks the pharmacist first', () => {
  const p = E.plan(item({ name: 'Dolo 650' }), { takeBack: 'unsure' });
  assert.strictEqual(p.route, 'takeback');
  assert.ok(p.steps[0].toLowerCase().indexOf('ring the pharmacist') === 0, p.steps[0]);
});
t('a take-back plan always carries the fallback method', () => {
  const p = E.plan(item({ name: 'Dolo 650' }), { takeBack: 'yes' });
  assert.ok(p.fallback && p.fallback.route === 'sealed_bin');
});
t('the fallback for a syrup forbids the drain', () => {
  const p = E.plan(item({ name: 'Zincovit', form: 'liquid' }), { takeBack: 'no' });
  assert.ok(p.steps.join(' ').toLowerCase().indexOf('do not pour it down a drain') !== -1);
});
t('every plan names at least one source', () => {
  ['tablet', 'liquid', 'inhaler', 'injection'].forEach((form) => {
    const p = E.plan(item({ name: 'X', form }), { takeBack: 'no' });
    assert.ok(p.sourceIds.length > 0, form);
  });
});
t('every source id resolves to a real source', () => {
  const ids = new Set(D.SOURCES.map((s) => s.id));
  ['tablet', 'liquid', 'inhaler', 'injection'].forEach((form) => {
    E.plan(item({ name: 'X', form }), {}).sourceIds.forEach((id) => assert.ok(ids.has(id), id));
  });
  D.LEARN_CARDS.forEach((c) => assert.ok(ids.has(c.source), c.id));
});

console.log('expiry');
t('the last day of the printed month is the last usable day', () => {
  const info = E.expiryInfo(item({ expMonth: 12, expYear: 2026 }), new Date('2026-12-31T22:00:00'));
  assert.strictEqual(info.state, 'soon');
  assert.ok(info.daysLeft >= 0);
});
t('the day after expiry is expired', () => {
  const info = E.expiryInfo(item({ expMonth: 12, expYear: 2026 }), new Date('2027-01-01T00:30:00'));
  assert.strictEqual(info.state, 'expired');
  assert.strictEqual(info.label, 'Expired');
});
t('two months past expiry reads as months', () => {
  const info = E.expiryInfo(item({ expMonth: 9, expYear: 2026 }), new Date('2026-12-10T00:00:00'));
  assert.strictEqual(info.label, 'Expired 2 mo');
});
t('within 30 days is flagged before it expires', () => {
  const info = E.expiryInfo(item({ expMonth: 12, expYear: 2026 }), new Date('2026-12-10T00:00:00'));
  assert.strictEqual(info.state, 'soon');
  assert.strictEqual(info.daysLeft, 22);
});
t('an opened syrup can pass its use-by while still in date', () => {
  const info = E.expiryInfo(
    item({ expMonth: 6, expYear: 2027, openedOn: '2026-10-26', useWithinDays: 30 }),
    new Date('2026-12-10T00:00:00'));
  assert.strictEqual(info.state, 'past-window');
  assert.strictEqual(info.label, 'Past its use-by');
});
t('a missing expiry date does not pretend to know', () => {
  const info = E.expiryInfo(item({ expMonth: 0, expYear: 0 }), new Date());
  assert.strictEqual(info.state, 'unknown');
});

console.log('antibiotic hint');
t('common antibiotic suffixes are recognised', () => {
  ['Amoxicillin', 'Azithromycin', 'Ciprofloxacin', 'Doxycycline', 'Cefixime'].forEach((n) => {
    assert.ok(E.looksAntibiotic({ name: n }), n);
  });
});
t('ordinary medicines are not flagged', () => {
  ['Dolo 650', 'Metformin', 'Telma', 'Zincovit'].forEach((n) => {
    assert.ok(!E.looksAntibiotic({ name: n }), n);
  });
});

console.log('\n' + passed + ' passed, ' + fails.length + ' failed');
if (fails.length) {
  fails.forEach((f) => console.log('  ' + f));
  process.exit(1);
}
