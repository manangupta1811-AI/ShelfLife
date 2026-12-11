# ShelfLife

A household medicine shelf that knows when things expire, and what to do with each one when they do.

Most homes have a drawer of half-used strips and expired bottles. The two habits most people fall back on, the bin and the drain, are the two worst options for antibiotics, hormones and strong painkillers. India's drug regulator published a way out in 2025: designated drug take-back sites that states and chemists' associations may set up, and a short list of medicines a household should flush instead. ShelfLife turns that document into something a family can actually use.

<p align="center"><img src="docs/icon.png" width="120" alt="ShelfLife icon"></p>

## What it does

- **Records the shelf.** Name, strength, form, quantity, expiry month. Optional: opened date and the label's own use-by window.
- **Watches the dates.** A printed month means the whole month is usable, so the last day counts. Expiring, expired and past-use-by are three different states, because they lead to different actions.
- **Routes every item.** A rule engine reads the form, the active ingredient and whether it is an antibiotic, then returns one route with numbered steps and the source behind it.
- **Builds a return bag.** Items group by route so one trip to a take-back point covers everything, with a shareable slip that carries no patient details.
- **Asks a pharmacist.** A ready-to-send message: "Do you accept expired medicines for take-back?"
- **Keeps a daily nudge.** One local notification a day, and only when something needs a look.
- **Stays offline.** No account, no network, no analytics. Data sits in the phone's storage and in a native mirror, so a cleared WebView store loses nothing.

## The routes

| Route | When it applies | Source |
| --- | --- | --- |
| Take-back point | The default for almost everything | CDSCO 2025, section 9 |
| Flush it | Active ingredient is one of the 17 on the CDSCO flush list | CDSCO 2025, Annexure D |
| Pharmacist or hospital | Cytotoxic and other hazardous medicines | CDSCO 2025 (antineoplastics) |
| Sharps container | Injections, needles, pen needles | Bio-Medical Waste Rules 2016 |
| Return the inhaler | Pressurised canisters | WHO |
| Sealed household bin | Only when no take-back point can be reached | WHO / US FDA |

Order matters and is tested: a needle is never a flush item, a cytotoxic medicine never becomes a bin item, and an antibiotic is never flushed.

## Sources

Every rule in the app points at a published document, and the app shows the same list:

1. **CDSCO, Guidance Document on Disposal of Expired/Unused Drugs (2025)** - Central Drugs Standard Control Organisation, Ministry of Health & Family Welfare, India. Take-back sites for households, and the 17-medicine flush list (Annexure D). <https://dca.telangana.gov.in/openfile.php?f=359>
2. **Bio-Medical Waste Management Rules, 2016** - Ministry of Environment, Forest and Climate Change, India. <https://cpcb.nic.in/bio-medical-waste-rules/>
3. **Disposal of Unused Medicines: What You Should Know** - US FDA. The sealed-bag household method. <https://www.fda.gov/drugs/safe-disposal-medicines/disposal-unused-medicines-what-you-should-know>
4. **Guidelines for the safe disposal of unwanted pharmaceuticals** - WHO. <https://www.who.int/publications/i/item/guidelines-for-safe-disposal-of-unwanted-pharmaceuticals-in-and-after-emergencies>

The app is guidance, not medical advice. It does not tell anyone to start, stop or change a medicine.

## Run it

The app is plain HTML, CSS and JavaScript. No build step, no framework, no dependencies.

```bash
# the web version, straight from the folder
python3 -m http.server 8000 --directory app
# then open http://localhost:8000
```

`?demo=1` loads a sample shelf so you can see the states without typing nine medicines.

## Build the Android app

The APK is built without Gradle: `aapt2` compiles resources, `javac` compiles four Java files, `d8` dexes them, `apksigner` signs.

```bash
export ANDROID_SDK=$HOME/sdk          # needs build-tools 34 and platform android-34
export SHELFLIFE_KEYSTORE=~/keys/shelflife.keystore
export SHELFLIFE_PASSFILE=~/keys/pass.txt
bash tools/build.sh
```

Output: `build/ShelfLife-<version>.apk`, about 200 KB. The web bundle is copied into `android/assets/app` at build time, so the APK always ships the same code the browser runs.

Release builds must keep the same package name and signing key: that is what lets a new APK install over the old one without touching the data.

## Test

```bash
node tests/engine.test.js    # 26 checks on the routing rules and the expiry maths
node tests/flow.test.js      # 22 checks driving the real UI in headless Chrome
```

The flow test adds a medicine, checks the route it gets, bags it, opens the slip, hands it over, changes the take-back setting, exports a backup, wipes storage and restores it.

## Layout

```
app/                     the app itself, runs in a browser or a WebView
  index.html
  assets/css/app.css
  assets/js/data.js      sources, flush list, forms, learn cards
  assets/js/engine.js    pure functions: plan(item, settings), expiryInfo(item)
  assets/js/store.js     storage, migration, backup, sample shelf
  assets/js/ui.js        screens and events
android/                 the shell: WebView, notifications, file picker, data mirror
tools/build.sh           the APK build
tools/make_icons.py      the icon, drawn in code
tests/                   engine and flow tests
docs/                    sources, write-ups, video script
```

## Limits, stated plainly

- The flush list covers the 17 medicines CDSCO published. New medicines are added by the regulator, not by this app.
- Take-back points are not mapped. The CDSCO guidance says State Drugs Control Departments and chemists' associations may set up sites at designated locations; it does not say every chemist accepts returns, so the app never claims one does. It asks you to ring first and writes the message for you.
- No barcode scanning: Indian pack barcodes do not resolve to a public medicine database, so the app does not pretend they do.
- The rules have not been reviewed by a clinician or a pharmacist. Until that happens the app calls itself a prototype on every screen (a strip at the top, a line in More > About, and a card on the Learn screen) and tells you not to use it for a real disposal decision.
- Nothing here has been tested on a large group of households. The measurement plan in `docs/writeup-arbiter.md` says how that would be done.

## Licence

MIT. The two bundled fonts are Fraunces and Manrope, both under the SIL Open Font License; see `docs/fonts.md`.
