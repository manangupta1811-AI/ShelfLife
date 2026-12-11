# ShelfLife

ShelfLife keeps a household's medicines, watches their expiry dates, and tells you what to do with each one when it goes. It is an offline Android app (WebView around a small web app) that runs from a single APK.

![The shelf](video/shots/01-shelf.png)

## What it does

- Records a medicine with name, strength, form, quantity and expiry month. Opened date and the label's own use-by window are optional.
- Treats a printed month as valid to its last day, and keeps three states apart: expiring soon, expired, and past its use-by after opening.
- Gives each medicine one route with numbered steps and the source behind it: a designated drug take-back point, the CDSCO flush list, a pharmacist for hazardous medicines, a sharps container, or the sealed household bin as a last resort.
- Collects items into a return bag grouped by route, with a slip you can share as text. The slip carries no patient details.
- Sends one reminder a day, and only when something is actually due.

![One route per medicine](video/shots/03-item-takeback.png)

## The screens

| Screen | What it is for |
| --- | --- |
| Shelf | Everything recorded, with what needs you now at the top |
| Item | One medicine: its dates, its route, the steps, the source |
| Add / edit | Name and expiry month are required; everything else sharpens the route |
| Return | The bag, grouped by route, and the slip |
| Learn | Seven short cards on the rules, plus what the app cannot do |
| More | Reminders, backup and restore, sources, about |

More screenshots are in `video/shots/`.

## Built with

- Vanilla JavaScript, HTML and CSS for the app itself, no framework, no build step for the web part
- Java for the Android wrapper (`android/`), WebView plus a reminder receiver and a boot receiver
- A build script that goes aapt2, javac, d8, zipalign, apksigner, with no Gradle
- Node for the tests and the demo video capture

## Install the APK

There is no prebuilt APK in this repository. Build one:

```
JAVA_HOME=/path/to/jdk-17 bash tools/build.sh
```

That writes `build/ShelfLife-<version>.apk`. Install it on a phone with "install unknown apps" allowed for your file manager. Data survives an update as long as the APK is signed with the same key.

## Tests

```
node tests/engine.test.js
node tests/flow.test.js
```

The first drives the routing and expiry rules. The second drives the real interface in headless Chrome: add a medicine, read its route, bag it, open the slip, hand it over, change the take-back setting, export a backup, wipe storage, restore it.

## Where the rules come from

- CDSCO, Guidance Document on Disposal of Expired/Unused Drugs (2025): the take-back section and the Annexure D flush list
- Bio-Medical Waste Management Rules, 2016
- WHO, Guidelines for the safe disposal of unwanted pharmaceuticals
- US FDA, Disposal of Unused Medicines

Every route in the app names its source, and the Learn screen links the documents.

The app labels itself a prototype on every screen: no pharmacist has reviewed the routes yet, and it cannot tell you which shop near you runs a take-back point. It is guidance, not medical advice.

## Licence

MIT. See `LICENSE`.
