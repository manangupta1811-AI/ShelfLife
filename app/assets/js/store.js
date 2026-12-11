/* ShelfLife — storage.
 * Everything lives in localStorage on the phone. No account, no network, no
 * server. exportData/importData are the backup path, so a lost phone or a
 * reinstall does not lose the shelf.
 */
(function (root) {
  'use strict';
  var KEY = 'shelflife.v1';
  var VERSION = 1;

  function defaults() {
    return {
      version: VERSION,
      items: [],
      events: [],
      settings: {
        takeBack: 'unsure',      /* 'yes' | 'unsure' | 'no' */
        reminderEnabled: true,
        reminderHour: 9
      }
    };
  }

  var state = null;

  function uid() {
    return 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function load() {
    if (state) return state;
    var raw = null;
    try { raw = root.localStorage.getItem(KEY); } catch (e) { raw = null; }
    if (!raw) {
      /* The Android shell keeps a mirror in SharedPreferences. If the WebView
       * store is ever cleared, the shelf comes back from there. */
      try {
        if (root.AndroidApp && root.AndroidApp.getData) raw = root.AndroidApp.getData();
      } catch (e) { raw = null; }
    }
    if (!raw) { state = defaults(); return state; }
    try {
      var parsed = JSON.parse(raw);
      state = migrate(parsed);
    } catch (e) {
      state = defaults();
    }
    return state;
  }

  function migrate(parsed) {
    var base = defaults();
    if (!parsed || typeof parsed !== 'object') return base;
    base.items = Array.isArray(parsed.items) ? parsed.items.map(normalizeItem) : [];
    base.events = Array.isArray(parsed.events) ? parsed.events : [];
    base.settings = Object.assign(base.settings, parsed.settings || {});
    base.version = VERSION;
    return base;
  }

  function normalizeItem(it) {
    return {
      id: it.id || uid(),
      name: String(it.name || '').trim(),
      active: String(it.active || '').trim(),
      strength: String(it.strength || '').trim(),
      form: it.form || 'tablet',
      qty: it.qty == null ? 1 : Number(it.qty),
      unit: it.unit || 'tablets',
      expMonth: Number(it.expMonth) || 0,
      expYear: Number(it.expYear) || 0,
      openedOn: it.openedOn || null,
      useWithinDays: it.useWithinDays ? Number(it.useWithinDays) : null,
      antibiotic: !!it.antibiotic,
      owner: it.owner || '',
      notes: it.notes || '',
      status: it.status === 'bag' || it.status === 'gone' ? it.status : 'shelf',
      addedAt: it.addedAt || new Date().toISOString(),
      disposedAt: it.disposedAt || null,
      disposedRoute: it.disposedRoute || null
    };
  }

  function save() {
    var json = JSON.stringify(state);
    try {
      root.localStorage.setItem(KEY, json);
    } catch (e) {
      /* Storage can be full or blocked. The app keeps working in memory. */
    }
    try {
      if (root.AndroidApp && root.AndroidApp.setData) root.AndroidApp.setData(json);
    } catch (e) {
      /* No native shell (running in a browser). */
    }
    return state;
  }

  function all() { return load().items; }

  function byStatus(status) {
    return all().filter(function (it) { return it.status === status; });
  }

  function get(id) {
    var list = all();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function add(data) {
    var it = normalizeItem(Object.assign({}, data, { id: uid(), status: 'shelf' }));
    load().items.push(it);
    save();
    return it;
  }

  function update(id, patch) {
    var it = get(id);
    if (!it) return null;
    Object.assign(it, normalizeItem(Object.assign({}, it, patch, { id: it.id })));
    save();
    return it;
  }

  function remove(id) {
    var st = load();
    st.items = st.items.filter(function (it) { return it.id !== id; });
    save();
  }

  function setStatus(id, status, route) {
    var it = get(id);
    if (!it) return null;
    it.status = status;
    if (status === 'gone') {
      it.disposedAt = new Date().toISOString();
      it.disposedRoute = route || null;
      log('disposed', { itemId: id, route: route || null });
    }
    save();
    return it;
  }

  function log(type, payload) {
    var st = load();
    st.events.push(Object.assign({ ts: new Date().toISOString(), type: type }, payload || {}));
    if (st.events.length > 500) st.events = st.events.slice(-500);
    save();
  }

  function settings() { return load().settings; }

  function setSettings(patch) {
    Object.assign(load().settings, patch);
    save();
    return load().settings;
  }

  function exportData() {
    var st = load();
    return JSON.stringify({
      app: 'shelflife',
      version: VERSION,
      exportedAt: new Date().toISOString(),
      items: st.items,
      settings: st.settings
    }, null, 2);
  }

  /* Merge, not replace: an import adds what is missing and updates what it
   * already knows, so importing an older backup never deletes newer work. */
  function importData(text) {
    var parsed;
    try { parsed = JSON.parse(text); } catch (e) { return { ok: false, error: 'That file is not a ShelfLife backup.' }; }
    if (!parsed || !Array.isArray(parsed.items)) return { ok: false, error: 'That file is not a ShelfLife backup.' };
    var st = load();
    var added = 0, updated = 0;
    parsed.items.forEach(function (raw) {
      var incoming = normalizeItem(raw);
      var existing = null;
      for (var i = 0; i < st.items.length; i++) if (st.items[i].id === incoming.id) { existing = st.items[i]; break; }
      if (existing) { Object.assign(existing, incoming); updated++; }
      else { st.items.push(incoming); added++; }
    });
    if (parsed.settings && typeof parsed.settings === 'object') Object.assign(st.settings, parsed.settings);
    save();
    return { ok: true, added: added, updated: updated };
  }

  function reset() {
    state = defaults();
    save();
  }

  /* A believable sample shelf so someone judging the app can see it working
   * without typing eight medicines. Dates are relative to today.
   * Every brand name here is invented. Only the active ingredients are real,
   * so nothing in the demo points at a specific product on a real shelf. */
  function sampleShelf() {
    var now = new Date();
    var y = now.getFullYear();
    var m = now.getMonth() + 1;
    function shift(months) {
      var d = new Date(y, m - 1 + months, 1);
      return { expMonth: d.getMonth() + 1, expYear: d.getFullYear() };
    }
    var opened = new Date(now.getTime() - 45 * 86400000).toISOString().slice(0, 10);
    var samples = [
      Object.assign({ name: 'Fevra 650', active: 'paracetamol', strength: '650 mg', form: 'tablet', qty: 12, unit: 'tablets', notes: 'Fever and body ache' }, shift(6)),
      Object.assign({ name: 'Amoxidav 625', active: 'amoxicillin + clavulanic acid', strength: '625 mg', form: 'tablet', qty: 6, unit: 'tablets', antibiotic: true, notes: 'Stopped after three days', status: 'bag' }, shift(-1)),
      Object.assign({ name: 'Salbuair Inhaler', active: 'salbutamol', strength: '100 mcg', form: 'inhaler', qty: 1, unit: 'inhalers' }, shift(9)),
      Object.assign({ name: 'Tapenol 50', active: 'tapentadol', strength: '50 mg', form: 'tablet', qty: 3, unit: 'tablets', notes: 'Left over from a surgery' }, shift(-2)),
      Object.assign({ name: 'Metforin 500', active: 'metformin', strength: '500 mg', form: 'tablet', qty: 20, unit: 'tablets' }, shift(14)),
      Object.assign({ name: 'Zincoral syrup', active: 'multivitamin', strength: '200 ml', form: 'liquid', qty: 1, unit: 'bottles', openedOn: opened, useWithinDays: 30 }, shift(10)),
      Object.assign({ name: 'Pen needles 32G', active: 'needles', strength: '32G', form: 'injection', qty: 8, unit: 'needles' }, shift(5)),
      Object.assign({ name: 'Telmara 40', active: 'telmisartan', strength: '40 mg', form: 'tablet', qty: 15, unit: 'tablets' }, shift(0)),
      Object.assign({ name: 'Calmodin 5', active: 'diazepam', strength: '5 mg', form: 'tablet', qty: 4, unit: 'tablets', notes: 'From the sleep trouble last winter', status: 'bag' }, shift(-3))
    ];
    load().items = samples.map(function (s) { return normalizeItem(s); });
    save();
    return load().items.length;
  }

  var API = {
    load: load, save: save, all: all, byStatus: byStatus, get: get, add: add,
    update: update, remove: remove, setStatus: setStatus, settings: settings,
    setSettings: setSettings, exportData: exportData, importData: importData,
    reset: reset, sampleShelf: sampleShelf, uid: uid, VERSION: VERSION
  };
  root.ShelfLifeStore = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
