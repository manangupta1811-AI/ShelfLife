# ShelfLife — demo video script (2:30, no face, no voice)

Silent by design: every line below appears as a caption, so the video needs no
narration and no voice. If a voice is added later, these captions are the script.

Target length 2:30. Both events cap at 3:00, so there is room if a scene runs long.

| # | Time | On screen | Caption (exact text) |
| --- | --- | --- | --- |
| 1 | 0:00-0:12 | Dark title card, the app mark | Every home has a drawer of medicines nobody will finish. |
| 2 | 0:12-0:24 | Same card, second line | When it gets cleared out, they go in the bin, or down the drain. Both put the drug into soil and water. |
| 3 | 0:24-0:40 | Learn card, "The 17 medicines you should flush" open | India's drug regulator published the answer in 2025: designated take-back sites, and 17 medicines a household should flush instead. |
| 4 | 0:40-0:52 | Learn card, "Take-back first" | Almost nobody has read it. ShelfLife turns it into an app. |
| 5 | 0:52-1:08 | Shelf screen, sample shelf | Ten seconds per medicine: name, strength, form, expiry month. |
| 6 | 1:08-1:18 | Add form, filled in | An opened syrup can pass its use-by long before its printed date. The app tracks both. |
| 7 | 1:18-1:34 | Item screen, Tapentadol (flush route) | One route per medicine, with the steps and the annexure it comes from. |
| 8 | 1:34-1:48 | Item screen, Fevra 650 (take-back route) | Plain tablets go to a take-back point, with the bin method only as a stated fallback. |
| 9 | 1:48-2:00 | Item screen, needles (sharps route) | Needles are never a bin item. Cytotoxic medicines never are either. |
| 10 | 2:00-2:14 | Return bag, then the slip | Everything groups by route, so one trip covers the drawer, with a slip that carries no patient details. |
| 11 | 2:14-2:24 | More screen: reminder, backup | A daily nudge only when something is due. Offline, no account, and a backup file that restores. |
| 12 | 2:24-2:30 | Closing card | Guidance, not medical advice. Rules from CDSCO 2025, WHO and the US FDA, cited in the app. |

## Recording notes

- Captured from the real app at 390x844 in headless Chrome, the same bundle the
  APK ships.
- The last card should carry the repo line: `github.com/<owner>/shelflife`.
- No music track is included, because nothing here is licensed for one. Add a
  track only from a source that permits it.

## Recording notes

- Every frame shows the app's own prototype strip (top of every screen). Do not crop it out: the video must not look like a finished tool that a pharmacist has checked.
- The sample shelf uses invented brand names (Fevra 650, Amoxidav 625, Salbuair Inhaler, Tapenol 50, Metforin 500, Zincoral syrup, Pen needles 32G, Telmara 40, Calmodin 5). Only the active ingredients are real, so no frame points at a specific product.

## Timing of the rendered file

The rendered `video/shelflife-demo.mp4` runs 2:36 at 1920x1080, silent, captions only. Each scene holds about 12 seconds and the closing card holds longer, so treat the timecodes in the table above as scene order rather than exact seconds.
