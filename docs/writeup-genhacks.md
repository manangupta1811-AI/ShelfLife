# ShelfLife — GenHacks, Healthcare & Environmental track

## Inspiration

Every house has the drawer: half-used strips, a syrup from last winter, a painkiller from a surgery. When it is finally cleared out, those medicines go in the bin or down the drain, because nobody knows what else to do with them. Both routes put active drugs into soil and water, and leftover antibiotics in particular are one of the quiet drivers of resistant infections. India's drug regulator published guidance in 2025 that fixes most of this: designated take-back sites that states and chemists' associations may set up, and a short list of medicines that a household should flush instead. Almost nobody has read it. ShelfLife is that document turned into something a family can use in ten seconds per medicine.

## What it does

ShelfLife keeps a household's medicine shelf, watches the dates, and tells you the safe way to get rid of each item.

- Record a medicine with its strength, form, quantity and expiry month. Optionally add the opened date and the label's use-by window, because an opened syrup can expire long before its printed date.
- The shelf sorts itself into what needs attention: expiring soon, expired, past its use-by.
- Each item gets one route with numbered steps, a reason in plain language, and the source: a designated take-back point, the flush list, a pharmacist for hazardous medicines, a sharps container, an inhaler return, or the sealed household bin as a last resort.
- Put items in a return bag. The bag groups them by route so one trip covers everything, and prepares a slip with no patient details for the counter, shareable as text.
- Ask a pharmacist with one tap: the app writes the message.
- A daily reminder, only when something is actually due.
- Fully offline. No account, no server, no analytics.

## How I built it

The app is plain HTML, CSS and JavaScript with no framework, wrapped in a small Android WebView shell, so the same code runs in a browser and on the phone.

The core is a rule engine of pure functions. `plan(item, settings)` takes what the household knows about a medicine (form, active ingredient, whether it is an antibiotic, whether a take-back point is reachable) and returns exactly one route, ordered steps, cautions and the source behind it. The order of the rules is the safety property: a needle never becomes a flush item, a cytotoxic medicine never becomes a bin item, an antibiotic is never flushed, and a medicine on the CDSCO flush list outranks the general take-back advice. `expiryInfo(item)` treats a printed month as valid until its last day and keeps "expired" separate from "past its use-by after opening", because the two lead to different actions.

The Android side is three Java files: a WebView, a bridge that mirrors the shelf into SharedPreferences so a cleared WebView store cannot lose a household's data, a daily AlarmManager notification that stays silent when nothing is due, and the system file picker for JSON backups. The APK is built without Gradle, with aapt2, javac, d8 and apksigner, and comes out around 200 KB.

Testing: 26 unit checks on the routing rules and the expiry maths, plus 22 end-to-end checks that drive the real interface in headless Chrome, from adding a medicine through to restoring a backup after the storage is wiped.

## Tools used

JavaScript, HTML and CSS with no libraries; Java on the Android shell; Android build-tools 34 and OpenJDK directly; Node.js for the tests; puppeteer-core and Chrome headless to drive the interface; Python and PIL for the icon; Fraunces and Manrope fonts under the SIL Open Font License. No generative AI wrote the medical rules: they are transcribed from the CDSCO guidance document and cited in the app.

## Challenges

The hardest part was not the code. It was deciding what the app is allowed to say. Disposal advice is health-adjacent, so a wrong sentence is worse than a missing feature. The resolution was to make every route point at a published source, to keep the app out of treatment advice entirely, and to state the limits in the app: the flush list is the regulator's list, not the app's, and take-back availability is a local fact the app refuses to guess. No pharmacist has reviewed the routes yet, so the app carries a prototype label on every screen and tells the user not to rely on it for a real disposal.

The second challenge was honesty about defaults. "Never flush" is the safe-sounding advice, and for 17 medicines it is wrong. Getting that inversion right, and explaining it without encouraging people to flush everything, shaped the whole information design.

## What's next

A pharmacist review of every route, then a pilot with 20 households, measuring the share of disposed medicines that reach a take-back point instead of the bin. After that: a take-back point registry filled by chemists, barcode entry once an Indian medicine database is publicly resolvable, and a Hindi interface, since the households most exposed to this problem are the least likely to read English.
