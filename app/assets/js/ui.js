/* ShelfLife — interface.
 * Plain DOM, no framework. Every screen is a function that returns HTML, and a
 * single delegated click handler routes data-act attributes to actions.
 */
(function () {
  'use strict';

  var D = window.ShelfLifeData;
  var E = window.ShelfLifeEngine;
  var S = window.ShelfLifeStore;
  var app = document.getElementById('app');

  var state = {
    view: 'shelf',
    id: null,
    q: '',
    filter: 'all',
    open: {},
    sheet: null
  };

  var SOURCE_SHORT = {
    cdsco: 'CDSCO 2025',
    bmw: 'Bio-medical Waste Rules 2016',
    fda: 'US FDA',
    who: 'WHO'
  };

  var ICONS = {
    tablet: '<circle cx="12" cy="12" r="7.5"/><path d="M9.4 10.4a3.4 3.4 0 0 1 2.2-1.6"/>',
    capsule: '<rect x="3.2" y="8.4" width="17.6" height="7.2" rx="3.6"/><path d="M12 8.6v6.8"/>',
    bottle: '<path d="M9.5 3h5v2.4l1.9 2.6a2 2 0 0 1 .36 1.16V19a2 2 0 0 1-2 2h-5.5a2 2 0 0 1-2-2V9.16A2 2 0 0 1 7.6 8L9.5 5.4z"/><path d="M7.7 12.5h8.6"/>',
    dropper: '<path d="M12 3.2c3 3.9 5 6.4 5 8.9a5 5 0 0 1-10 0c0-2.5 2-5 5-8.9z"/>',
    tube: '<rect x="7.4" y="6.4" width="9.2" height="14.4" rx="3"/><path d="M9.6 6.4V3.6h4.8v2.8"/>',
    inhaler: '<rect x="8.2" y="9" width="7.6" height="11.4" rx="2.6"/><path d="M11 9V6.2h5.2V9"/>',
    syringe: '<path d="M14.4 3.6l6 6M17.6 6.4l-9.2 9.2-3.6 1.2 1.2-3.6 9.2-9.2M11 5.6l7.4 7.4"/>',
    patch: '<rect x="3.8" y="3.8" width="16.4" height="16.4" rx="5"/><circle cx="12" cy="12" r="4.2"/>',
    sachet: '<path d="M7.4 3.4h9.2l-1.2 17.2H8.6z"/><path d="M8.2 8.4h7.6"/>',
    box: '<rect x="4" y="7.2" width="16" height="13" rx="2.4"/><path d="M4 11.4h16M9.2 7.2V3.8h5.6v3.4"/>',
    shelf: '<path d="M3.4 11.2h17.2M3.4 19.4h17.2"/><rect x="6.4" y="6.6" width="4.6" height="4.6" rx="2.3"/><rect x="13" y="14.8" width="4.6" height="4.6" rx="2.3"/>',
    bag: '<path d="M4.4 11.6v6.6a2 2 0 0 0 2 2h11.2a2 2 0 0 0 2-2v-6.6"/><path d="M8.6 11.2L12 7.2l3.4 4"/><path d="M12 7.4v8.4"/>',
    book: '<path d="M4 4.8h6.4a2.4 2.4 0 0 1 2.4 2.4v12.6a2.4 2.4 0 0 0-2.4-2.4H4z"/><path d="M20 4.8h-6.4a2.4 2.4 0 0 0-2.4 2.4v12.6a2.4 2.4 0 0 1 2.4-2.4H20z"/>',
    sliders: '<path d="M4 8.4h3.2M11.6 8.4H20M4 15.6h8.4M16.8 15.6H20"/><circle cx="9.2" cy="8.4" r="2.4"/><circle cx="14.4" cy="15.6" r="2.4"/>',
    plus: '<path d="M12 5.2v13.6M5.2 12h13.6"/>',
    chev: '<path d="M6.4 9.6l5.6 5.6 5.6-5.6"/>',
    back: '<path d="M14.6 5.4L8 12l6.6 6.6"/>',
    search: '<circle cx="10.8" cy="10.8" r="6.4"/><path d="M15.6 15.6L20 20"/>'
  };

  function icon(name, extra) {
    var path = ICONS[name] || ICONS.box;
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (extra || '') + '>' + path + '</svg>';
  }

  var MARK = '<svg class="mark" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
    '<rect x="3.4" y="8.2" width="4.6" height="9.4" rx="2.3" fill="#FF7E5F"/>' +
    '<rect x="9.4" y="5.4" width="4.6" height="12.2" rx="2.3" fill="#C6F76F"/>' +
    '<rect x="15.4" y="10.6" width="4.6" height="7" rx="2.3" fill="#7FD1F7"/>' +
    '<path d="M3 19.4h18" stroke="#3A5A4C" stroke-width="1.6" stroke-linecap="round"/></svg>';

  /* ---------- helpers ---------- */

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function formLabel(id) {
    for (var i = 0; i < D.FORMS.length; i++) if (D.FORMS[i].id === id) return D.FORMS[i].label;
    return 'Medicine';
  }

  function formGlyph(id) {
    for (var i = 0; i < D.FORMS.length; i++) if (D.FORMS[i].id === id) return D.FORMS[i].glyph;
    return 'box';
  }

  function toneFor(info) {
    if (!info) return 'tone-muted';
    if (info.state === 'expired') return 'tone-coral';
    if (info.state === 'soon' || info.state === 'past-window') return 'tone-amber';
    return 'tone-lime';
  }

  function shelfItems() {
    return S.byStatus('shelf').map(function (it) {
      return { it: it, info: E.expiryInfo(it) };
    });
  }

  function dueItems(rows) {
    return rows.filter(function (r) {
      return r.info.state === 'expired' || r.info.state === 'soon' || r.info.state === 'past-window';
    }).sort(function (a, b) {
      var av = a.info.daysLeft == null ? 9999 : a.info.daysLeft;
      var bv = b.info.daysLeft == null ? 9999 : b.info.daysLeft;
      return av - bv;
    });
  }

  function metaLine(it) {
    var bits = [formLabel(it.form)];
    if (it.strength) bits.push(it.strength);
    if (it.qty) bits.push(it.qty + ' ' + (it.unit || ''));
    if (it.antibiotic) bits.push('Antibiotic');
    return bits.join(' \u00b7 ');
  }

  function itemRow(it, info) {
    var tone = toneFor(info);
    return '<button class="item ' + tone + '" data-act="item:' + it.id + '">' +
      '<span class="glyph">' + icon(formGlyph(it.form)) + '</span>' +
      '<span class="mid"><span class="name">' + esc(it.name || 'Unnamed medicine') + '</span>' +
      '<span class="meta">' + esc(metaLine(it)) + '</span></span>' +
      '<span class="badge">' + esc(info.label) + '</span></button>';
  }

  function sourceLine(ids) {
    var names = (ids || []).map(function (id) { return SOURCE_SHORT[id] || id; });
    return 'Source: ' + names.join(' \u00b7 ');
  }

  /* ---------- shell ---------- */

  function protoBar() {
    return '<div class="proto"><b>Prototype</b><span>Disposal routes have not been checked by a pharmacist yet. Do not use ShelfLife to decide a real disposal.</span></div>';
  }

  function top() {
    return '<header class="top"><div class="brand">' + MARK +
      '<span class="brand-name">ShelfLife</span></div>' +
      '<span class="chip">Not medical advice</span></header>';
  }

  function tabs() {
    var t = [
      { id: 'shelf', label: 'Shelf', icon: 'shelf' },
      { id: 'return', label: 'Return', icon: 'bag' },
      { id: 'learn', label: 'Learn', icon: 'book' },
      { id: 'more', label: 'More', icon: 'sliders' }
    ];
    return '<nav class="tabs">' + t.map(function (x) {
      var on = (state.view === x.id) || (x.id === 'shelf' && (state.view === 'item' || state.view === 'edit'));
      return '<button class="tab' + (on ? ' on' : '') + '" data-act="nav:' + x.id + '">' + icon(x.icon) +
        '<span>' + x.label + '</span></button>';
    }).join('') + '</nav>';
  }

  function render() {
    var body = '';
    if (state.view === 'shelf') body = viewShelf();
    else if (state.view === 'item') body = viewItem();
    else if (state.view === 'edit') body = viewEdit();
    else if (state.view === 'return') body = viewReturn();
    else if (state.view === 'learn') body = viewLearn();
    else if (state.view === 'more') body = viewMore();
    app.innerHTML = '<div class="wrap">' + top() + protoBar() + body + '</div>' + tabs() +
      (state.view === 'shelf' ? '<button class="fab" data-act="add" aria-label="Add a medicine">' + icon('plus') + '</button>' : '') +
      (state.sheet ? sheet() : '');
    syncReminder();
    if (window.AndroidApp && window.AndroidApp.setRoot) {
      window.AndroidApp.setRoot(state.view === 'shelf' && !state.sheet);
    }
  }

  /* ---------- shelf ---------- */

  function viewShelf() {
    var rows = shelfItems();
    var due = dueItems(rows);
    var expired = rows.filter(function (r) { return r.info.state === 'expired'; }).length;
    var soon = rows.filter(function (r) { return r.info.state === 'soon'; }).length;
    var windowed = rows.filter(function (r) { return r.info.state === 'past-window'; }).length;

    var html = '<section class="hero"><h1>Your shelf</h1><p class="sub">' +
      (rows.length === 0 ? 'Nothing recorded yet.' : rows.length + ' medicine' + (rows.length === 1 ? '' : 's') + ' \u00b7 ' + due.length + ' need' + (due.length === 1 ? 's' : '') + ' you') +
      '</p></section>';

    html += '<div class="stats">' +
      '<div class="stat tone-lime"><b>' + rows.length + '</b><span>On the shelf</span></div>' +
      '<div class="stat tone-amber"><b>' + soon + '</b><span>Expiring soon</span></div>' +
      '<div class="stat tone-coral"><b>' + expired + '</b><span>Expired</span></div>' +
      '<div class="stat tone-sky"><b>' + windowed + '</b><span>Past use-by</span></div>' +
      '</div>';

    if (rows.length === 0) {
      html += '<div class="empty" style="margin-top:18px">' +
        '<h3>Start with one box</h3>' +
        '<p>Add the medicines in your house. ShelfLife watches the dates and tells you what to do with each one when it goes.</p>' +
        '<div class="actions"><button class="btn primary wide" data-act="add">Add a medicine</button>' +
        '<button class="btn ghost wide" data-act="sample">Load a sample shelf</button></div></div>';
      return html;
    }

    if (due.length) {
      html += '<div class="sec-head"><h2>Needs you now</h2><span class="count">' + due.length + '</span></div>' +
        '<div class="list">' + due.slice(0, 4).map(function (r) { return itemRow(r.it, r.info); }).join('') + '</div>';
    }

    var q = state.q.trim().toLowerCase();
    var filtered = rows.filter(function (r) {
      if (q && (r.it.name + ' ' + r.it.active).toLowerCase().indexOf(q) === -1) return false;
      if (state.filter === 'expiring') return r.info.state === 'soon';
      if (state.filter === 'expired') return r.info.state === 'expired' || r.info.state === 'past-window';
      if (state.filter === 'opened') return !!r.it.openedOn;
      return true;
    });

    html += '<div class="sec-head"><h2>All medicines</h2><span class="count">' + filtered.length + '</span></div>';
    html += '<div class="search"><input type="text" id="q" placeholder="Search name or salt" value="' + esc(state.q) + '" autocomplete="off"></div>';
    html += '<div class="chips">' + ['all', 'expiring', 'expired', 'opened'].map(function (f) {
      var label = { all: 'All', expiring: 'Expiring', expired: 'Expired', opened: 'Opened' }[f];
      return '<button class="chip-btn' + (state.filter === f ? ' on' : '') + '" data-act="filter:' + f + '">' + label + '</button>';
    }).join('') + '</div>';

    html += '<div class="list">' + (filtered.length
      ? filtered.map(function (r) { return itemRow(r.it, r.info); }).join('')
      : '<div class="empty"><h3>Nothing here</h3><p>No medicine matches that.</p></div>') + '</div>';
    return html;
  }

  /* ---------- item detail ---------- */


  function routeCard(plan, statusChip) {
    var tone = 'tone-' + plan.tone;
    return '<div class="route ' + tone + '">' +
      '<div class="route-top"><span class="kicker">What to do with it</span><span class="rlabel">' + esc(statusChip || plan.label) + '</span></div>' +
      '<h3>' + esc(plan.headline) + '</h3>' +
      '<ol class="steps">' + plan.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' +
      (plan.cautions && plan.cautions.length ? '<ul class="cautions">' + plan.cautions.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul>' : '') +
      '<p class="why">' + esc(plan.why) + '</p>' +
      '<p class="src">' + esc(sourceLine(plan.sourceIds)) + '</p></div>';
  }

  function viewItem() {
    var it = S.get(state.id);
    if (!it) { state.view = 'shelf'; return viewShelf(); }
    var info = E.expiryInfo(it);
    var plan = E.plan(it, S.settings());
    var tone = 'tone-' + plan.tone;
    var pct = info.daysLeft == null ? 0 : (info.daysLeft < 0 ? 100 : Math.max(2, Math.min(100, Math.round(info.daysLeft / 365 * 100))));

    var html = '<button class="back" data-act="nav:shelf">' + icon('back') + ' Shelf</button>';
    html += '<div class="itemhead ' + toneFor(info) + '"><span class="glyph lg">' + icon(formGlyph(it.form)) + '</span>' +
      '<div><h1>' + esc(it.name || 'Unnamed medicine') + '</h1>' +
      '<p class="sub">' + esc(metaLine(it)) + ' \u00b7 ' + esc(info.label) + '</p></div></div>';
    html += '<div class="lifebar ' + toneFor(info) + '"><span style="width:' + pct + '%"></span></div>';

    if (it.status === 'bag') {
      html += routeCard(plan, 'In the return bag');
      html += '<div class="actions"><button class="btn ghost wide" data-act="unbag:' + it.id + '">Take it out of the bag</button></div>';
      return html;
    }
    if (it.status === 'gone') {
      html += '<div class="route tone-muted"><div class="route-top"><span class="kicker">Status</span><span class="rlabel">Gone</span></div>' +
        '<h3>This one has left the house</h3><p class="why">Marked on ' + esc((it.disposedAt || '').slice(0, 10)) + '. ShelfLife keeps the count so you can see what your household does over time.</p></div>';
      html += '<div class="actions"><button class="btn ghost wide" data-act="del:' + it.id + '">Delete from history</button></div>';
      return html;
    }

    html += routeCard(plan, it.status === 'bag' ? 'In the return bag' : null);

    if (plan.fallback && S.settings().takeBack !== 'yes') {
      html += '<details style="margin-top:14px"><summary>If you cannot reach a take-back point</summary>' +
        '<p class="why" style="border-top:0;padding-top:10px">' + esc(plan.fallback.why) + '</p>' +
        '<ol class="steps" style="margin-top:12px">' + plan.fallback.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol></details>';
    }

    var primary = plan.route === 'takeback' || plan.route === 'pharmacist'
      ? { act: 'bag:' + it.id, label: 'Move to return bag' }
      : { act: 'dispose:' + it.id + ':' + plan.route, label: { flush: 'I flushed it', sharps: 'It is in the sharps box', inhaler: 'A pharmacist took it', sealed_bin: 'Sealed and binned' }[plan.route] || 'Mark it gone' };

    html += '<div class="actions"><button class="btn primary wide" data-act="' + primary.act + '">' + esc(primary.label) + '</button>' +
      '<div class="row"><button class="btn ghost" data-act="edit:' + it.id + '">Edit</button>' +
      '<button class="btn ghost" data-act="dispose:' + it.id + ':used">Used it up</button></div>' +
      '<button class="btn text" data-act="del:' + it.id + '">Delete this medicine</button></div>';
    return html;
  }

  /* ---------- add / edit ---------- */

  function viewEdit() {
    var it = state.id ? S.get(state.id) : null;
    var v = it || { name: '', active: '', strength: '', form: 'tablet', qty: 1, unit: 'tablets', expMonth: new Date().getMonth() + 1, expYear: new Date().getFullYear() + 1, antibiotic: false, openedOn: '', useWithinDays: '', notes: '' };
    var now = new Date();
    var years = [];
    for (var y = now.getFullYear(); y <= now.getFullYear() + 12; y++) years.push(y);
    var months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

    var html = '<button class="back" data-act="' + (it ? 'item:' + it.id : 'nav:shelf') + '">' + icon('back') + ' Back</button>';
    html += '<section class="hero" style="padding-top:12px"><h1>' + (it ? 'Edit medicine' : 'Add a medicine') + '</h1>' +
      '<p class="sub">Only the name and the expiry month are needed. Everything else makes the route sharper.</p></section>';

    html += '<form id="itemform" data-id="' + (it ? it.id : '') + '" autocomplete="off">' +
      '<div class="field"><label class="lbl" for="f-name">Medicine name</label>' +
      '<input type="text" id="f-name" name="name" required placeholder="As printed on the box" value="' + esc(v.name) + '"></div>' +
      '<div class="field"><label class="lbl" for="f-active">Active ingredient, if you know it</label>' +
      '<input type="text" id="f-active" name="active" placeholder="e.g. paracetamol, tapentadol" value="' + esc(v.active) + '">' +
      '<p class="hint">ShelfLife checks this against the CDSCO flush list.</p></div>' +
      '<div class="field"><label class="lbl" for="f-strength">Strength</label>' +
      '<input type="text" id="f-strength" name="strength" placeholder="e.g. 650 mg" value="' + esc(v.strength) + '"></div>';

    html += '<div class="field"><span class="lbl">Form</span><div class="formchips" id="formchips">' +
      D.FORMS.map(function (f) {
        return '<button type="button" class="' + (v.form === f.id ? 'on' : '') + '" data-act="form:' + f.id + '">' + esc(f.label) + '</button>';
      }).join('') + '</div><input type="hidden" name="form" id="f-form" value="' + esc(v.form) + '"></div>';

    html += '<div class="formgrid"><div class="field"><label class="lbl" for="f-qty">How many</label>' +
      '<input type="number" id="f-qty" name="qty" min="0" step="1" value="' + esc(v.qty) + '"></div>' +
      '<div class="field"><label class="lbl" for="f-unit">Counted in</label>' +
      '<select id="f-unit" name="unit">' + ['tablets', 'capsules', 'bottles', 'tubes', 'inhalers', 'needles', 'sachets', 'doses', 'items'].map(function (u) {
        return '<option value="' + u + '"' + (v.unit === u ? ' selected' : '') + '>' + u + '</option>';
      }).join('') + '</select></div></div>';

    html += '<div class="formgrid"><div class="field"><label class="lbl" for="f-month">Expires (month)</label>' +
      '<select id="f-month" name="expMonth">' + months.map(function (m, i) {
        return '<option value="' + (i + 1) + '"' + (Number(v.expMonth) === i + 1 ? ' selected' : '') + '>' + m + '</option>';
      }).join('') + '</select></div>' +
      '<div class="field"><label class="lbl" for="f-year">Expires (year)</label>' +
      '<select id="f-year" name="expYear">' + years.map(function (yy) {
        return '<option value="' + yy + '"' + (Number(v.expYear) === yy ? ' selected' : '') + '>' + yy + '</option>';
      }).join('') + '</select></div></div>';
    html += '<p class="hint" style="margin:-6px 0 14px">A printed month means the whole month is fine, so ShelfLife treats the last day of that month as the last usable day.</p>';

    html += '<div class="field"><label class="check"><input type="checkbox" name="antibiotic"' + (v.antibiotic ? ' checked' : '') + '> This is an antibiotic</label>' +
      '<p class="hint">Names often end in -cillin, -mycin, -floxacin or start with cef-. Ask a pharmacist if you are not sure.</p></div>';

    html += '<details><summary>Opened it already?</summary>' +
      '<div class="formgrid" style="margin-top:12px"><div class="field"><label class="lbl" for="f-opened">Opened on</label>' +
      '<input type="date" id="f-opened" name="openedOn" value="' + esc((v.openedOn || '').slice(0, 10)) + '"></div>' +
      '<div class="field"><label class="lbl" for="f-within">Use within (days)</label>' +
      '<input type="number" id="f-within" name="useWithinDays" min="1" placeholder="as the label says" value="' + esc(v.useWithinDays || '') + '"></div></div>' +
      '<p class="hint">Syrups and drops often carry a use-by after opening. ShelfLife uses your number, not a guess.</p></details>';

    html += '<div class="field" style="margin-top:14px"><label class="lbl" for="f-notes">Note</label>' +
      '<input type="text" id="f-notes" name="notes" placeholder="Who it was for, or why it stopped" value="' + esc(v.notes) + '"></div>';

    html += '<div class="actions"><button class="btn primary wide" type="submit">' + (it ? 'Save changes' : 'Add to the shelf') + '</button>' +
      '<button class="btn ghost wide" type="button" data-act="' + (it ? 'item:' + it.id : 'nav:shelf') + '">Cancel</button></div></form>';
    return html;
  }

  /* ---------- return bag ---------- */

  var ROUTE_ORDER = ['takeback', 'flush', 'pharmacist', 'sharps', 'inhaler', 'sealed_bin'];
  var GROUP_DONE = {
    takeback: 'Mark these as handed over',
    flush: 'Mark these as flushed',
    pharmacist: 'Mark these as handed over',
    sharps: 'Mark the sharps box as handed over',
    inhaler: 'Mark these as returned',
    sealed_bin: 'Mark these as binned'
  };
  var ROUTE_NOTE = {
    takeback: 'Hand these over together at the counter.',
    flush: 'These leave the house at the toilet, today.',
    pharmacist: 'Ask before handing these over. Not every counter takes them.',
    sharps: 'Sealed sharps go to a hospital or a pharmacy that takes them.',
    inhaler: 'A pharmacy that accepts inhalers takes these.',
    sealed_bin: 'Sealed in a bag, into the household bin, never a drain.'
  };

  function viewReturn() {
    var bag = S.byStatus('bag').map(function (it) { return { it: it, info: E.expiryInfo(it), plan: E.plan(it, S.settings()) }; });
    var html = '<section class="hero"><h1>Return bag</h1><p class="sub">' +
      (bag.length ? bag.length + ' medicine' + (bag.length === 1 ? '' : 's') + ' waiting to leave the house.' : 'Nothing waiting to leave the house.') +
      '</p></section>';

    if (!bag.length) {
      html += '<div class="empty"><h3>The bag is empty</h3>' +
        '<p>Open any medicine and tap "Move to return bag". The bag groups everything by the way it should leave, so one trip covers it all.</p>' +
        '<div class="actions"><button class="btn primary wide" data-act="nav:shelf">Go to the shelf</button></div></div>';
      return html;
    }

    var groups = {};
    bag.forEach(function (r) {
      var key = r.plan.route;
      (groups[key] = groups[key] || []).push(r);
    });

    html += ROUTE_ORDER.filter(function (k) { return groups[k]; }).map(function (k) {
      var rows = groups[k];
      var tone = 'tone-' + rows[0].plan.tone;
      return '<div class="group ' + tone + '">' +
        '<div class="group-head"><span class="dot"></span><h2>' + esc(rows[0].plan.label) + '</h2><span class="count">' + rows.length + '</span></div>' +
        '<p class="group-note">' + esc(ROUTE_NOTE[k] || '') + '</p>' +
        '<div class="list">' + rows.map(function (r) { return itemRow(r.it, r.info); }).join('') + '</div>' +
        '<div class="actions"><button class="btn ghost sm wide" data-act="clear:' + k + '">' + esc(GROUP_DONE[k] || 'Mark this group handed over') + '</button></div>' +
        '</div>';
    }).join('');

    html += '<div class="bag-actions">' +
      '<button class="btn primary wide" data-act="sheet:slip">Show the slip</button>' +
      '<button class="btn ghost wide" data-act="ask">Ask a pharmacist</button></div>';
    return html;
  }

  /* ---------- learn ---------- */

  function viewLearn() {
    var html = '<section class="hero"><h1>How disposal works</h1>' +
      '<p class="sub">Seven short cards. Each one comes from a published rule, not from habit.</p></section>';
    html += '<div class="panel tone-amber"><h2>What ShelfLife cannot do</h2>' +
      '<p class="sub">It does not know which shops near you run a take-back point, it cannot tell whether a pharmacist will accept a particular medicine, and no pharmacist has checked these routes yet. It is a prototype: ask before you act on it. Where the answer is unclear the app sends you to a pharmacist rather than guessing.</p></div>';
    html += D.LEARN_CARDS.map(function (c) {
      var open = !!state.open[c.id];
      return '<div class="card tone-' + c.tone + (open ? ' open' : '') + '">' +
        '<button class="card-head" data-act="learn:' + c.id + '"><span class="dot"></span><h3>' + esc(c.title) + '</h3>' +
        '<span class="chev">' + icon('chev') + '</span></button>' +
        '<div class="card-body"><p>' + esc(c.body) + '</p>' +
        '<p class="src">' + esc(sourceLine([c.source])) + '</p></div></div>';
    }).join('');
    html += '<div class="panel"><h2>Read the rules yourself</h2><p class="sub">ShelfLife repeats these documents; it does not replace them.</p>' +
      '<ul class="srcs">' + D.SOURCES.map(function (s) {
        return '<li><b>' + esc(s.title) + '</b><span>' + esc(s.publisher) + '. ' + esc(s.used) + '</span>' +
          '<a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.url) + '</a></li>';
      }).join('') + '</ul></div>';
    return html;
  }

  /* ---------- more ---------- */

  function viewMore() {
    var st = S.settings();
    var opts = [['yes', 'I have one'], ['unsure', 'Not sure'], ['no', "I don't"]];
    var html = '<section class="hero"><h1>More</h1><p class="sub">Settings, your data, and where every rule comes from.</p></section>';

    html += '<div class="panel"><h2>Take-back point</h2>' +
      '<p class="sub">Routes change with what you can actually reach.</p>' +
      '<div class="seg">' + opts.map(function (o) {
        return '<button class="' + (st.takeBack === o[0] ? 'on' : '') + '" data-act="takeback:' + o[0] + '">' + o[1] + '</button>';
      }).join('') + '</div></div>';

    html += '<div class="panel"><h2>Reminder</h2>' +
      '<div class="row-item"><div><div class="t">Daily check</div><div class="d">A quiet nudge at ' + st.reminderHour + ':00 if something is due.</div></div>' +
      '<button class="switch' + (st.reminderEnabled ? ' on' : '') + '" data-act="reminder" aria-label="Toggle the daily reminder"></button></div>' +
      '<div class="row-item"><div><div class="t">Hour</div><div class="d">Local time on this phone.</div></div>' +
      '<div class="seg" style="margin:0;width:150px">' + [8, 9, 18, 20].map(function (hh) {
        return '<button class="' + (st.reminderHour === hh ? 'on' : '') + '" data-act="hour:' + hh + '">' + hh + '</button>';
      }).join('') + '</div></div></div>';

    html += '<div class="panel"><h2>Your data</h2>' +
      '<p class="sub">Everything sits on this phone. No account, no server, nothing leaves unless you send it.</p>' +
      '<div class="actions"><button class="btn ghost wide" data-act="export">Save a backup file</button>' +
      '<button class="btn ghost wide" data-act="import">Restore from a backup</button>' +
      '<button class="btn text" data-act="sample">Load a sample shelf</button></div></div>';

    html += '<div class="panel"><h2>About</h2>' +
      '<p class="sub">ShelfLife keeps a household\'s medicines, watches their expiry dates, and routes each one to a safe ending. It is guidance, not medical advice: for anything about your own treatment, ask a doctor or a pharmacist. It is also a prototype: its disposal routes have not been reviewed by a pharmacist, and it cannot tell you which shop near you runs a take-back point.</p>' +
      '<div class="row-item"><span class="d">Status</span><span class="t">Prototype, not checked by a pharmacist</span></div>' +
      '<div class="row-item"><span class="d">Version</span><span class="t">' + esc(window.SHELFLIFE_VERSION || '1.0.0') + '</span></div>' +
      '<div class="row-item"><span class="d">Rules</span><span class="t">CDSCO 2025, WHO, US FDA</span></div>' +
      '<div class="row-item"><span class="d">Network</span><span class="t">Not used</span></div></div>';
    return html;
  }

  /* ---------- the slip ---------- */

  function slipHTML() {
    var bag = S.byStatus('bag').map(function (it) { return { it: it, info: E.expiryInfo(it), plan: E.plan(it, S.settings()) }; });
    var today = new Date();
    var dateStr = today.getDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][today.getMonth()] + ' ' + today.getFullYear();
    var rows = bag.map(function (r) {
      return '<tr><td class="n">' + esc(r.it.name) + (r.it.strength ? '<br><span style="font-weight:400;color:#6B7A73">' + esc(r.it.strength) + '</span>' : '') + '</td>' +
        '<td>' + esc(r.it.qty + ' ' + (r.it.unit || '')) + '</td>' +
        '<td>' + esc((r.it.expMonth ? r.it.expMonth + '/' : '') + (r.it.expYear || '')) + '</td>' +
        '<td><span class="route-tag">' + esc(r.plan.label) + '</span></td></tr>';
    }).join('');
    return '<div class="slip"><div class="slip-head"><b>ShelfLife</b><span>' + dateStr + '</span></div>' +
      '<h2>Medicines for safe disposal</h2>' +
      '<p>These medicines are expired or no longer needed at home and should be destroyed through the bio-medical waste system. Please accept them if you run a drug take-back point, or tell me where the nearest one is.</p>' +
      '<table><thead><tr><th>Medicine</th><th>Qty</th><th>Exp</th><th>Route</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<p class="slip-foot">Routes are based on the CDSCO Guidance Document on Disposal of Expired/Unused Drugs (2025): designated take-back sites, and the Annexure D flush list. Ask the pharmacist to confirm. This slip carries no patient details.</p></div>';
  }

  function sheet() {
    return '<div class="sheet-back" data-act="close"></div><div class="sheet">' + slipHTML() +
      '<div class="actions"><button class="btn primary wide" data-act="share">Share this slip</button>' +
      '<button class="btn ghost wide" data-act="close">Close</button></div></div>';
  }

  /* ---------- actions ---------- */

  function toast(msg) {
    var old = document.querySelector('.toast');
    if (old) old.remove();
    var el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 2400);
  }

  function bagText() {
    var bag = S.byStatus('bag');
    var lines = bag.map(function (it) { return '\u2022 ' + it.name + ' ' + (it.strength || '') + ' (' + it.qty + ' ' + (it.unit || '') + ', exp ' + it.expMonth + '/' + it.expYear + ')'; });
    return 'Medicines for safe disposal\n' + lines.join('\n') + '\n\nRoutes per CDSCO guidance (2025). No patient details on this list.';
  }

  function doExport() {
    var data = S.exportData();
    var name = 'shelflife-backup-' + new Date().toISOString().slice(0, 10) + '.json';
    if (window.AndroidApp && window.AndroidApp.saveBackup) {
      window.AndroidApp.saveBackup(name, data);
      toast('Choose where to save the backup');
      return;
    }
    var blob = new Blob([data], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast('Backup saved');
  }

  function doImport(text) {
    var res = S.importData(text);
    if (!res.ok) { toast(res.error || 'That file could not be read'); return; }
    render();
    toast('Restored ' + res.added + ' new, updated ' + res.updated);
  }

  function doImportDialog() {
    if (window.AndroidApp && window.AndroidApp.pickBackup) { window.AndroidApp.pickBackup(); return; }
    var inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'application/json,.json';
    inp.onchange = function () {
      var f = inp.files && inp.files[0];
      if (!f) return;
      var r = new FileReader();
      r.onload = function () { doImport(String(r.result)); };
      r.readAsText(f);
    };
    inp.click();
  }

  function askChemist() {
    var n = S.byStatus('bag').length;
    var msg = n
      ? 'Hello, I have ' + n + ' expired medicine' + (n === 1 ? '' : 's') + ' at home. Does your shop accept expired medicines for safe disposal (drug take-back)? I can bring them today.'
      : 'Hello, do you accept expired medicines for safe disposal (drug take-back)?';
    var url = 'sms:?body=' + encodeURIComponent(msg);
    try { window.location.href = url; } catch (e) { toast('No messaging app found'); }
  }

  function shareSlip() {
    var text = bagText();
    if (window.AndroidApp && window.AndroidApp.shareText) { window.AndroidApp.shareText('Medicines for safe disposal', text); return; }
    if (navigator.share) { navigator.share({ title: 'Medicines for safe disposal', text: text }).catch(function () {}); return; }
    if (navigator.clipboard) { navigator.clipboard.writeText(text).then(function () { toast('Slip copied'); }); return; }
    toast('Sharing is not available here');
  }

  function syncReminder() {
    if (!window.AndroidApp || !window.AndroidApp.setReminder) return;
    var rows = shelfItems();
    var due = dueItems(rows);
    var expired = due.filter(function (r) { return r.info.state === 'expired'; }).length;
    var soon = due.filter(function (r) { return r.info.state === 'soon'; }).length;
    var win = due.filter(function (r) { return r.info.state === 'past-window'; }).length;
    var parts = [];
    if (expired) parts.push(expired + ' expired');
    if (soon) parts.push(soon + ' expiring');
    if (win) parts.push(win + ' past use-by');
    var payload = { enabled: S.settings().reminderEnabled, hour: S.settings().reminderHour, text: parts.join(' \u00b7 ') };
    window.AndroidApp.setReminder(JSON.stringify(payload));
  }

  function saveForm(form) {
    var fd = new FormData(form);
    var data = {
      name: String(fd.get('name') || '').trim(),
      active: String(fd.get('active') || '').trim(),
      strength: String(fd.get('strength') || '').trim(),
      form: String(fd.get('form') || 'tablet'),
      qty: Number(fd.get('qty') || 0),
      unit: String(fd.get('unit') || 'tablets'),
      expMonth: Number(fd.get('expMonth') || 0),
      expYear: Number(fd.get('expYear') || 0),
      antibiotic: fd.get('antibiotic') === 'on',
      openedOn: fd.get('openedOn') ? String(fd.get('openedOn')) : null,
      useWithinDays: fd.get('useWithinDays') ? Number(fd.get('useWithinDays')) : null,
      notes: String(fd.get('notes') || '')
    };
    if (!data.name) { toast('Give it a name first'); return; }
    var id = form.getAttribute('data-id');
    if (id) {
      S.update(id, data);
      state.view = 'item';
      state.id = id;
    } else {
      var it = S.add(data);
      state.view = 'item';
      state.id = it.id;
    }
    render();
    toast(id ? 'Saved' : 'On the shelf');
  }

  /* ---------- events ---------- */

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var parts = el.getAttribute('data-act').split(':');
    var act = parts[0];
    var arg = parts[1];

    if (act === 'nav') { state.view = arg; state.id = null; state.sheet = null; render(); window.scrollTo(0, 0); return; }
    if (act === 'item') { state.view = 'item'; state.id = arg; render(); window.scrollTo(0, 0); return; }
    if (act === 'add') { state.view = 'edit'; state.id = null; render(); window.scrollTo(0, 0); return; }
    if (act === 'edit') { state.view = 'edit'; state.id = arg; render(); window.scrollTo(0, 0); return; }
    if (act === 'filter') { state.filter = arg; render(); return; }
    if (act === 'form') {
      var hidden = document.getElementById('f-form');
      if (hidden) hidden.value = arg;
      Array.prototype.forEach.call(document.querySelectorAll('#formchips button'), function (b) {
        b.classList.toggle('on', b.getAttribute('data-act') === 'form:' + arg);
      });
      return;
    }
    if (act === 'bag') {
      S.setStatus(arg, 'bag');
      render();
      toast('In the return bag');
      return;
    }
    if (act === 'unbag') { S.setStatus(arg, 'shelf'); render(); return; }
    if (act === 'dispose') {
      var route = parts[2] || null;
      S.setStatus(arg, 'gone', route);
      state.view = 'shelf';
      state.id = null;
      render();
      toast('Counted. Thank you for doing that properly.');
      return;
    }
    if (act === 'del') {
      if (window.confirm('Delete this medicine from ShelfLife?')) {
        S.remove(arg);
        state.view = 'shelf';
        state.id = null;
        render();
      }
      return;
    }
    if (act === 'clear') {
      S.byStatus('bag').forEach(function (it) {
        var plan = E.plan(it, S.settings());
        if (plan.route === arg) S.setStatus(it.id, 'gone', plan.route);
      });
      render();
      toast('Counted as handed over');
      return;
    }
    if (act === 'learn') { state.open[arg] = !state.open[arg]; render(); return; }
    if (act === 'sheet') { state.sheet = 'slip'; render(); return; }
    if (act === 'close') { state.sheet = null; render(); return; }
    if (act === 'share') { shareSlip(); return; }
    if (act === 'ask') { askChemist(); return; }
    if (act === 'export') { doExport(); return; }
    if (act === 'import') { doImportDialog(); return; }
    if (act === 'sample') {
      S.sampleShelf();
      state.view = 'shelf';
      render();
      toast('Sample shelf loaded');
      return;
    }
    if (act === 'takeback') { S.setSettings({ takeBack: arg }); render(); return; }
    if (act === 'reminder') { S.setSettings({ reminderEnabled: !S.settings().reminderEnabled }); render(); return; }
    if (act === 'hour') { S.setSettings({ reminderHour: Number(arg) }); render(); return; }
  });

  document.addEventListener('submit', function (e) {
    if (e.target && e.target.id === 'itemform') {
      e.preventDefault();
      saveForm(e.target);
    }
  });

  document.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'q') {
      state.q = e.target.value;
      var list = document.querySelectorAll('.list');
      /* Re-render only the list would lose focus; redraw and restore it. */
      var pos = e.target.selectionStart;
      render();
      var input = document.getElementById('q');
      if (input) { input.focus(); input.setSelectionRange(pos, pos); }
    }
  });

  /* Bridge back from the Android file picker. */
  window.ShelfLife = {
    importData: function (text) { doImport(text); },
    go: function (view, id) { state.view = view; state.id = id || null; render(); },
    /* Called by the Android back button. Returns true when it was handled. */
    back: function () {
      if (state.sheet) { state.sheet = null; render(); return true; }
      if (state.view !== 'shelf') { state.view = 'shelf'; state.id = null; render(); return true; }
      return false;
    }
  };

  /* ---------- boot ---------- */

  (function boot() {
    var params = new URLSearchParams(window.location.search);
    if (params.get('demo') === '1' && S.all().length === 0) S.sampleShelf();
    if (params.get('screen')) state.view = params.get('screen');
    var pid = params.get('id');
    if (pid === 'first') state.id = (S.all()[0] || {}).id;
    else if (pid && pid.indexOf('name:') === 0) {
      var needle = pid.slice(5).toLowerCase();
      var hit = S.all().filter(function (it) { return it.name.toLowerCase().indexOf(needle) !== -1; })[0];
      state.id = hit ? hit.id : null;
    } else if (pid) state.id = pid;
    if (params.get('sheet')) state.sheet = params.get('sheet');
    if (params.get('learn')) state.open[params.get('learn')] = true;
    render();
  })();
})();
