# ShelfLife — Arbiter Hacks V1, Theme Track (Rethinking Waste)

## The waste problem I targeted

Household medicines are the one waste stream where the wrong bin quietly becomes a public health problem. Expired and leftover medicines pile up in kitchen drawers, then leave the house one of two ways: the bin, where they sit in landfill and leach into soil and groundwater, or the drain, which is the fastest route into rivers. India has no nationwide household collection system, so both habits are the default. The specific problem ShelfLife targets is **the household's own disposal decision**: at the moment a person holds an expired strip, they do not know which of several legal, safe routes applies to that particular medicine, and the advice they have heard ("never flush") is wrong for a small, checkable set of drugs. The project's aim is to move each item to the correct route, and to measure success as the share of a household's disposed medicines that reach a take-back point or the flush list, instead of the bin.

**How I would measure whether it worked.** Three numbers, collected on the phone with no server: (1) the share of disposed items that went to a take-back point rather than the household bin, per household per month; (2) the count of antibiotics flushed or binned, which should stay at zero because the app never routes them to a drain; (3) the share of items where the app's route matches the CDSCO document for that medicine, checked by a pharmacist against a sample of 50 items. The pilot I would run is 20 households for four weeks, with a before-and-after question: "how did you dispose of the last expired medicine in your house?" A useful result is a rise in take-back share and zero flushed antibiotics. No such pilot has been run yet, so this is a plan, not a result.

## What it does

ShelfLife is an Android app that keeps a household's medicine shelf and routes each item to a safe ending.

- Add a medicine in about ten seconds: name, strength, form, quantity, expiry month. Optionally record the opened date and the label's own use-by window, because an opened syrup can pass its use-by while still inside its printed date.
- The shelf shows what needs attention now: expiring, expired, past use-by, each a different state.
- Every item gets one route with numbered steps, a plain-language reason, and the source behind it: take-back point, flush, pharmacist, sharps container, inhaler return, or the sealed household bin as a last resort.
- Items collect in a return bag, grouped by route, with a slip that carries no patient details, shareable as text, and a ready-to-send message asking a chemist whether they take expired medicines back.
- A daily local notification, only when something is due.
- Everything works offline. No account, no network, no analytics.

## The part that makes it more than a checklist

India's Central Drugs Standard Control Organisation published a *Guidance Document on Disposal of Expired/Unused Drugs* in 2025. Two things in it change what an app should say.

1. It asks State Drugs Control Departments, with the chemists' and druggists' associations, to set up **drug take-back sites** at designated locations for households, and it does not say that every chemist accepts returns. So the app never claims one does: where the answer is unclear it sends the user to a pharmacist.
2. It publishes a **flush list**: 17 medicines (14 distinct actives, mostly strong opioids plus diazepam, methylphenidate and sodium oxybate) where one dose can be fatal to someone they were not prescribed for. For these, the regulator says a household should flush them down the toilet or sink.

So the standard advice, "never flush anything", is wrong for a specific and verifiable set of medicines, and "just bin it" is wrong for almost everything else. ShelfLife encodes that distinction and cites the annexure it comes from. A household should not have to read a regulatory PDF to get this right.

## How I built it

- **App:** plain HTML, CSS and JavaScript, no framework, no build step. The same bundle runs in a browser and inside the Android WebView, which means the version judges can open is the version on the phone.
- **Rule engine:** `app/assets/js/engine.js` is pure functions with no DOM and no storage. `plan(item, settings)` returns a route, ordered steps, cautions, a reason and source ids. Rules are ordered so that a needle is never a flush item, a cytotoxic medicine never becomes a bin item, and an antibiotic is never flushed. `expiryInfo(item)` treats a printed month as valid to its last day and separates "expired" from "past its use-by after opening".
- **Android shell:** three Java files. A WebView, a bridge that mirrors the shelf into SharedPreferences so a cleared WebView store loses nothing, a daily AlarmManager notification that stays silent when nothing is due, and the system file picker for JSON backups.
- **Build:** no Gradle. `aapt2` compiles resources, `javac` compiles the Java, `d8` dexes, `apksigner` signs. The APK is about 200 KB.
- **Design:** a dark, high-contrast interface built for one hand, with two bundled typefaces (Fraunces and Manrope, both OFL) so it looks the same offline.
- **Tests:** 26 unit checks on routing and expiry, and 22 end-to-end checks that drive the real interface in headless Chrome: add a medicine, read its route, bag it, open the slip, hand it over, change the take-back setting, export a backup, wipe storage, restore it.

Tools used: Node.js for tests, Android build-tools 34 directly, Chrome headless for the flow tests and screenshots, Python and PIL for the icon.

## Honest state

Built and working: the whole app, the APK, the tests, the build. Not done: a clinician or pharmacist review of the rules (until that review happens the app labels itself a prototype on every screen and says not to use it for a real disposal decision); a pilot with real households; a directory of take-back points (which is a local fact, not something an app should invent). The flush list is fixed to the 2025 document, and the app says so.

## What's next

1. Pharmacist review of every route, then a pilot with 20 households using the measurement plan above.
2. A take-back point registry, filled by chemists rather than guessed.
3. Barcode entry once an Indian medicine database is publicly resolvable.
4. A Hindi interface: the households most exposed to this problem are the least likely to read English.
