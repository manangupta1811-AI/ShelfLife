/* ShelfLife — disposal engine.
 * Pure functions, no DOM, no storage. tests/engine.test.js drives this file.
 *
 * plan(item, settings) answers one question for one medicine: what should this
 * household actually do with it, and why. Rules are ordered: a cytotoxic
 * medicine never becomes a bin item, a needle never becomes a flush item, and
 * an active on the CDSCO flush list outranks the general "take it back" route.
 */
(function (root) {
  'use strict';
  var D = root.ShelfLifeData;
  var DAY = 86400000;

  function compact(s) {
    return String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9]+/g, '');
  }

  function longestMatch(hay, needles) {
    var best = null;
    for (var i = 0; i < needles.length; i++) {
      var n = needles[i];
      var key = compact(n.name || n);
      if (!key) continue;
      if (hay.indexOf(key) !== -1 && (!best || key.length > best.key.length)) {
        best = { key: key, entry: n };
      }
    }
    return best ? best.entry : null;
  }

  /* Flush list from CDSCO Annexure D. Longest match wins, so hydromorphone is
   * reported as hydromorphone and not as morphine. */
  function matchFlush(item) {
    var hay = compact((item.name || '') + ' ' + (item.active || ''));
    var needles = [];
    D.FLUSH_ACTIVES.forEach(function (f) {
      needles.push({ name: f.name, doc: f.doc });
      (f.also || []).forEach(function (alt) { needles.push({ name: alt, doc: f.doc }); });
    });
    return longestMatch(hay, needles);
  }

  function matchCytotoxic(item) {
    var hay = compact((item.name || '') + ' ' + (item.active || ''));
    return longestMatch(hay, D.CYTOTOXIC_ACTIVES);
  }

  /* A hint, never a decision: the user confirms this in the form. */
  function looksAntibiotic(item) {
    var words = String(item.name || '').toLowerCase().split(/[^a-z]+/).filter(Boolean);
    for (var i = 0; i < words.length; i++) {
      for (var j = 0; j < D.ANTIBIOTIC_HINTS.length; j++) {
        if (words[i].length > 5 && words[i].indexOf(D.ANTIBIOTIC_HINTS[j]) !== -1) return true;
      }
    }
    return false;
  }

  function isLiquid(item) { return D.LIQUID_FORMS.indexOf(item.form) !== -1; }

  /* Expiry: a printed month means the whole month is valid, so the last day of
   * that month is the final usable day. */
  function expiryInfo(item, now) {
    now = now || new Date();
    var y = parseInt(item.expYear, 10);
    var m = parseInt(item.expMonth, 10);
    if (!y || !m) return { state: 'unknown', daysLeft: null, label: 'No expiry date', end: null };
    var end = new Date(y, m, 0, 23, 59, 59, 999);
    var diff = end.getTime() - now.getTime();
    var daysLeft = diff < 0 ? -Math.ceil(-diff / DAY) : Math.round(diff / DAY);
    var state = diff < 0 ? 'expired' : (diff <= 30 * DAY ? 'soon' : 'ok');
    var label;
    if (state === 'expired') {
      var over = Math.abs(daysLeft);
      var months = Math.round(over / 30);
      label = over < 31 ? 'Expired' : 'Expired ' + months + ' mo';
    } else if (daysLeft === 0) {
      label = 'Last day today';
    } else {
      label = daysLeft + ' day' + (daysLeft === 1 ? '' : 's') + ' left';
    }
    var info = { state: state, daysLeft: daysLeft, label: label, end: end, discardBy: null, discardLabel: null };
    if (item.openedOn && item.useWithinDays) {
      var by = new Date(new Date(item.openedOn).getTime() + item.useWithinDays * DAY);
      info.discardBy = by;
      info.discardLabel = by < now ? 'Past its use-by after opening' : 'Use within ' + Math.ceil((by - now) / DAY) + ' days of opening';
      if (by < now && state !== 'expired') { info.state = 'past-window'; info.label = 'Past its use-by'; }
    }
    return info;
  }

  function takeBackSteps(item) {
    var steps = ['Keep it in its pack, with the label on. The pharmacist needs to read it.'];
    if (isLiquid(item)) steps.push('Check the cap is tight before it goes in the bag.');
    steps.push('Hand it in at a designated drug take-back point. In India these are set up by the State Drugs Control Department with the local chemists\' association, so not every shop has one.');
    steps.push('Do not know one near you? Ask a pharmacist, or ask your State Drugs Control Department where the nearest drop-off point is.');
    return steps;
  }

  function binPlan(item, extraWhy, cautions) {
    var steps = [
      'Scratch your name and the prescription details off the label.',
      isLiquid(item)
        ? 'Do not pour it down a drain. Pour the liquid into something absorbent, such as sawdust, soil or used coffee grounds, inside a sealable bag.'
        : 'Keep it in its blister or bottle. Do not crush tablets or open capsules.',
      'Mix it with something unappetising - used coffee grounds, soil or cat litter - inside a sealable bag.',
      'Seal the bag and put it in the household bin. Not a drain, not a fire.'
    ];
    return {
      route: 'sealed_bin',
      label: 'Sealed household bin',
      tone: 'muted',
      headline: 'No take-back point? Seal it and bin it.',
      steps: steps,
      why: extraWhy || 'This is the WHO and US FDA household method, and it is the last resort. CDSCO does not describe a household bin method of its own, so this one is adapted from those two. It keeps the medicine out of the water supply and out of reach, but the pack still goes to landfill.',
      cautions: cautions || ['Never give it to anyone else.'],
      sourceIds: ['fda', 'who']
    };
  }

  function takeBackPlan(item, settings, why) {
    var unsure = settings && settings.takeBack === 'unsure';
    var steps = takeBackSteps(item);
    if (unsure) {
      steps.unshift('Ring the pharmacist first and ask if they take back expired medicines. The Return screen has a message ready to send.');
    }
    return {
      route: 'takeback',
      label: 'Take-back point',
      tone: 'lime',
      headline: unsure ? 'Ask a pharmacist, then hand it over' : 'Hand this in at a take-back point',
      steps: steps,
      why: why || 'CDSCO asks State Drugs Control Departments, with the chemists\' and druggists\' associations, to set up drug take-back sites at designated locations, so returned medicines are destroyed through the bio-medical waste system instead of a landfill. It does not say every chemist accepts them, and ShelfLife cannot check which shop near you is one.',
      cautions: [],
      sourceIds: ['cdsco', 'bmw'],
      fallback: binPlan(item)
    };
  }

  function plan(item, settings) {
    settings = settings || {};
    var cyto = matchCytotoxic(item);
    var flush = matchFlush(item);
    var noTakeBack = settings.takeBack === 'no';

    if (cyto) {
      return {
        route: 'pharmacist',
        label: 'Pharmacist or hospital',
        tone: 'violet',
        headline: 'Ask a pharmacist or hospital to take this',
        steps: [
          'Keep it in its original pack and put that inside a second bag.',
          'Write "cytotoxic - do not open" on the outer bag.',
          'Ask a hospital pharmacy that handles cancer medicines whether they will take it. Most counters will not, and ShelfLife cannot tell you which ones do.'
        ],
        why: 'This is a cytotoxic or otherwise hazardous medicine. CDSCO keeps antineoplastics out of landfill and says they need high-temperature handling, so it must not be crushed, opened, flushed or put in household waste.',
        cautions: ['Keep it away from children and pregnant women until it is handed over.'],
        sourceIds: ['cdsco'],
        flags: { cytotoxic: true }
      };
    }

    if (item.form === 'injection') {
      return {
        route: 'sharps',
        label: 'Sharps container',
        tone: 'violet',
        headline: 'Put this in a sharps container',
        steps: [
          'Use a puncture-proof container with a lid: a sharps box from a chemist or hospital, or a thick plastic jar with a screw cap.',
          'Drop the needle in point-first. Do not recap it by hand.',
          'When it is three-quarters full, seal it and ask a hospital or pharmacy that accepts sharps whether they will take it.'
        ],
        why: 'A loose needle in household waste can injure a waste worker or a child. Hospitals and pharmacies already send their sharps to a bio-medical waste facility, which is why they are the right place to ask.',
        cautions: ['Never put a loose needle in a plastic bag or the bin.', 'There is no household sharps scheme ShelfLife can point you to: ask first.'],
        sourceIds: ['bmw'],
        flags: { sharps: true }
      };
    }

    if (flush) {
      return {
        route: 'flush',
        label: 'Flush it',
        tone: 'coral',
        headline: 'Flush this one: it is on the CDSCO flush list',
        steps: [
          'Check the pack says ' + (flush.doc || flush.name) + '. That active is on the list.',
          'Tip it into the toilet or the sink, a few at a time, and flush.',
          'Wash your hands, then put the empty pack in the bin.'
        ],
        why: 'One dose of this medicine can be fatal to someone it was not prescribed for, including a child or a pet. CDSCO puts it on the flush list so it leaves the house today. Handing it in at a take-back point that is open right now is just as safe.',
        cautions: ['Do not keep it in a drawer "for later".', 'Do not give it to anyone else, even for the same pain.'],
        sourceIds: ['cdsco'],
        flags: { flush: true }
      };
    }

    if (item.form === 'inhaler') {
      return {
        route: 'inhaler',
        label: 'Return the inhaler',
        tone: 'amber',
        headline: 'Ask a pharmacist to take the inhaler back',
        steps: [
          'Do not puncture, crush or burn it.',
          'Keep it away from heat until it leaves the house.',
          'Ask a pharmacist whether they will take it. If they will not, ask where the nearest designated drop-off point is.'
        ],
        why: 'An inhaler is a pressurised canister: puncturing or burning one releases the propellant at once. Handing it back keeps the canister and its plastic out of household waste.',
        cautions: ['Never put a full or partly used inhaler in household waste.', 'ShelfLife cannot confirm which pharmacy near you accepts them: ask first.'],
        sourceIds: ['who']
      };
    }

    if (item.antibiotic) {
      if (noTakeBack) {
        return binPlan(item,
          'Antibiotics belong at a take-back point: CDSCO ties careless antibiotic disposal to resistant infections in soil and water. With no take-back point reachable, the sealed-bin method is the next best thing, and a drain is never an option.',
          ['Do not put antibiotics down a drain.', 'Never give leftover antibiotics to anyone else, and never restart them on your own.']);
      }
      return takeBackPlan(item, settings,
        'Antibiotics are the one group where careless disposal has a public cost: CDSCO links careless antibiotic disposal to resistant infections in soil and water. A take-back point sends them to a facility that destroys them properly.');
    }

    if (noTakeBack) return binPlan(item);
    return takeBackPlan(item, settings);
  }

  var API = {
    plan: plan,
    expiryInfo: expiryInfo,
    matchFlush: matchFlush,
    matchCytotoxic: matchCytotoxic,
    looksAntibiotic: looksAntibiotic,
    compact: compact
  };
  root.ShelfLifeEngine = API;
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; }
})(typeof globalThis !== 'undefined' ? globalThis : this);
