# v0.14.0 verification (25 December 2026)

- New: one button recolours the whole app (menu, pages, buttons, skies, tiles) with a ripple from where you press; switching light and dark ripples too.
- Fixed: a refresh during setup lost the answers and went back to the first question. Unfinished answers are now kept in this browser under `lifeos.setup` and removed when setup ends. A refresh also keeps the scroll position.
- Changed: the door on the welcome says "Answer 5 more to open" instead of "Locked, 5 left".
- Checked in the browser: refresh in the middle of setup, on Fitness and part-way down the dashboard; all five palettes in order; the ripple stopped half-way; light and dark; the phone menu. No script errors.
- Contrast is tested for text and buttons on tiles, pages and skies in every palette and both themes. All 96 Node tests passed.
- Not tested: the reduced-motion setting (colours should change at once), how smooth the ripple is on slow machines, real phones, other browsers.

# v0.13.0 verification (25 December 2026)

- New: the dashboard as coloured tiles in five palettes, with count-ups and growing charts. The saved data format is unchanged; the palette is kept separately under `lifeos.palette`. No outside libraries or fonts.
- Text (4.5:1) and chart (3:1) contrast is tested on every tile colour, in all palettes and both themes.
- Checked by script against the saved data: water, routine, habits, mood, goals, tasks, planning, dragging a task to a new time, focus timer, add menu, assistant, quick add, last week and palettes. No script errors.
- Viewed at 1440, 1280, 900 and 375 px with sample data, very large numbers and an empty planner. No sideways scrolling, and all 14 pages still open.
- All 95 Node tests passed. After later layout and label changes, the 66 that do not need the server were run again and passed.
- Not tested: the reduced-motion setting, real phones, touch, other browsers.

# v0.12.0 verification (25 December 2026)

- New: walking (typed in or imported from a health export), a step goal, one-press workouts, one-press self-care ideas, and buttons on the empty Work page. Minutes now read "min", because "0m" looked like metres.
- The saved data gained `walks` and `settings.stepGoal`. Older saves and backups still open; a test covers this.
- Checked by script from an empty planner on all 14 pages: adding on every page that stores something, plus editing, ticking, deleting and undoing on most of them, start fresh and restore. No script errors.
- No sideways scrolling on any page at 375 px.
- All 92 Node tests passed. Import tests use files made for the test in the Apple Health, Samsung Health, Google Fit and Fitbit layouts.
- Not tested: exports from real devices, real phones, touch, other browsers, opening a backup by file picker.

# v0.11.0 verification (25 December 2026)

- New: questions about you, a daily routine built from the answers, ready-made options for what matters most, and an apartment with a locked door and real glasses in place of the small house and pond.
- The saved data gained `routine` and `profile`. Older saves and backups still open; a test covers this. Older versions of LifeOS drop these two parts if they open a newer save.
- Checked by script: the locked door and pressing the building with nothing filled in (stays on the welcome, saves nothing), each question, the glasses and jug, entering by the door, ticking by window and by list, adding a routine line, changing answers, skipping, and reloading. No script errors.
- Viewed at 1440 px and 375 px, light and dark, with no sideways scrolling at 375 px.
- All 85 Node tests passed.
- Not tested: opening a backup from the welcome screen, browsers without WebGL2, real phones, touch, other browsers.

# v0.10.0 verification (25 December 2026)

- New: a full-screen welcome with a five-step setup, and a greeting once a day with quick actions. The saved data format is unchanged; the last greeting date is kept separately under `lifeos.welcome`.
- Checked by script: every setup step, going back, skipping, starting with sample data, running setup again on an existing planner (nothing lost), closing it without saving, each daily action, pressing the model, turning the greeting off and on, and no second greeting on the same day. No script errors.
- Viewed at 1440 px and 375 px, with no sideways scrolling at 375 px.
- All 76 Node tests passed, three of them new.
- Not tested: opening a backup from the welcome screen, browsers without WebGL2, real phones, touch, other browsers.

# v0.9.0 verification (24 December 2026)

- New 3D models on LifeForge, Groceries, Notebook, Vision board, Assistant and Data & settings, so every page now has one.
- Every new model was pressed by script and did its job; undo was checked for groceries and LifeForge. No script errors.
- Looked at with sample data at 1440 px and 375 px. LifeForge, Groceries, Notebook and Vision board were also viewed very full (30 cards, 40 notes, 48 groceries, 6 versions).
- No sideways scrolling on these six pages at 375 px. Ticking groceries and changing versions kept the scroll position.
- The 3D pictures on the Vision board are drawn in small tiles, so they look coarser than the cards below, more so with many pictures.
- All 73 Node tests passed, six of them new: each model is built with nothing, a few and 80 records.
- Not tested: real phones, touch, other browsers, and drawing speed on a slow computer.

# v0.8.1 verification (24 December 2026)

- Fixed: pressing a button could scroll the page up (416 px on the Dashboard at 1440 px). Each press rebuilds the page, and the 3D model was briefly missing, so the page got shorter. The scroll position is now put back.
- Vision board cards no longer lift on hover.
- New: LifeOS asks for a name on first use and greets by time of day. Existing planners with no name are asked once. Skipping works.
- Scroll position measured across 72 presses at 1440 px and 73 at 375 px. The only moves were on Work, when a filter or a finished task left the list too short to stay scrolled.
- 226 button presses across all 14 pages gave no script errors. Downloads, restore and most delete buttons were left out of that sweep; deleting a grocery item and undoing it was checked separately.
- Not tested: real phones, touch, other browsers.

# v0.8.0 verification (24 December 2026)

- New: a Dashboard as the first page, and 3D models on Work, Calendar, Self-care, Fitness, Money and Goals. Saved data keeps the same format; no new packages. The focus timer keeps its state separately under `lifeos.focus`, which backups do not include.
- TypeScript build passed. All 66 Node tests passed, including new ones for planning a day, running late and quick notes.
- Checked in the Claude app's browser on Windows: all 14 pages at 375, 768 and 1180 px without sideways scrolling, and the new pages by eye in light or dark.
- Checked by script: every dashboard control, undo, dragging onto the timeline, the focus timer finishing, and pressing each 3D model.
- Not tested: real phones, touch dragging, screen readers, other browsers.

# v0.7.0 verification (24 December 2026)

- Redesigned from scratch: navigation, all 13 pages, dialogs, dark theme and the look of the 3D model. Saved data keeps the same format. The DM Sans font is bundled (open licence, `public/dm-sans-LICENSE.txt`); no new packages.
- TypeScript build passed. All 56 Node tests passed.
- Checked in the Claude app's browser on Windows: all 13 pages at 375, 768 and 1024 px without sideways scrolling, and at 1440 px by eye. Dark theme was checked by eye on Today, Money, LifeForge and Calendar.
- Without WebGL2 the model is replaced by a short message and the Plan list still works.
- Checked by script: adding and editing on every module, undo, drag on the model, note autosave, search, LifeForge apply and undo, backup, import, restore and start fresh.
- Not tested: real phones, touch dragging, screen readers, other browsers.

# v0.6.0 verification (24 December 2026)

- New: an interactive 3D day island on Today (`src/island.ts`, `src/gl.ts`). Plain WebGL2, no new packages, no network access. Saved data keeps the same format.
- TypeScript build passed. All Node tests passed, including new ones for the island's clock and layout.
- Checked in the Claude app's browser on Windows at desktop and 375 px widths, light and dark: turn, drag to a new hour, drag to the pond, undo, open an item, time slider.
- Not tested: real phones, touch dragging, screen readers, other browsers. Without WebGL2 the island is hidden and the Schedule card remains.

# v0.5.0 verification (24 December 2026)

- TypeScript build passed. 49 Node tests passed, none failed.
- Checked in Chrome on Windows: every module opens; add, edit, delete, undo, timeline apply and undo, image upload, backup, restore, import, v0.1 migration and damaged data.
- Every module fits a 390 px wide phone screen without sideways scrolling.
- Not tested: other browsers, screen readers, real phones.

# v0.1.3 verification

- TypeScript compilation passed.
- 29 Node tests passed, zero failed.
- Interactive Chromium blocked (ERR_BLOCKED_BY_ADMINISTRATOR). Windows, browser interaction, accessibility and responsive testing pending.
- No deployment or system changes.

```text

> lifeos-local-prototype@0.1.3 test
> node --test tests/*.test.mjs

TAP version 13
# Subtest: branch previews are nonmutating and count destination tasks
ok 1 - branch previews are nonmutating and count destination tasks
  ---
  duration_ms: 2.141854
  type: 'test'
  ...
# Subtest: apply and undo preserve completed tasks and new tasks
ok 2 - apply and undo preserve completed tasks and new tasks
  ---
  duration_ms: 1.171888
  type: 'test'
  ...
# Subtest: checkpoint survives backup round trip
ok 3 - checkpoint survives backup round trip
  ---
  duration_ms: 0.377516
  type: 'test'
  ...
# Subtest: reject completed, missing, stale, duplicate and invalid moves
ok 4 - reject completed, missing, stale, duplicate and invalid moves
  ---
  duration_ms: 0.530717
  type: 'test'
  ...
# Subtest: undo rejects changed task without mutating state
ok 5 - undo rejects changed task without mutating state
  ---
  duration_ms: 0.776785
  type: 'test'
  ...
# Subtest: malformed checkpoints rejected
ok 6 - malformed checkpoints rejected
  ---
  duration_ms: 0.236976
  type: 'test'
  ...
# Subtest: empty state and score
ok 7 - empty state and score
  ---
  duration_ms: 1.417036
  type: 'test'
  ...
# Subtest: round trip
ok 8 - round trip
  ---
  duration_ms: 1.368664
  type: 'test'
  ...
# Subtest: score by day
ok 9 - score by day
  ---
  duration_ms: 1.247331
  type: 'test'
  ...
# Subtest: reject duplicate and malformed data
ok 10 - reject duplicate and malformed data
  ---
  duration_ms: 0.316375
  type: 'test'
  ...
# Subtest: leap year
ok 11 - leap year
  ---
  duration_ms: 0.140911
  type: 'test'
  ...
# Subtest: week starts Monday and crosses year boundary
ok 12 - week starts Monday and crosses year boundary
  ---
  duration_ms: 2.51258
  type: 'test'
  ...
# Subtest: Sunday belongs to previous Monday
ok 13 - Sunday belongs to previous Monday
  ---
  duration_ms: 0.337427
  type: 'test'
  ...
# Subtest: date navigation across leap day
ok 14 - date navigation across leap day
  ---
  duration_ms: 0.182183
  type: 'test'
  ...
# Subtest: legacy task backup stays compatible
ok 15 - legacy task backup stays compatible
  ---
  duration_ms: 0.858538
  type: 'test'
  ...
# Subtest: DOM IDs are unique and static references exist
ok 16 - DOM IDs are unique and static references exist
  ---
  duration_ms: 0.645579
  type: 'test'
  ...
# Subtest: local assets only and local noindex
ok 17 - local assets only and local noindex
  ---
  duration_ms: 0.411508
  type: 'test'
  ...
# Subtest: server routes ignore queries while preserving the allowlist
    # Subtest: /
    ok 1 - /
      ---
      duration_ms: 9.87665
      type: 'test'
      ...
    # Subtest: /?utm_source=chatgpt.com
    ok 2 - /?utm_source=chatgpt.com
      ---
      duration_ms: 2.140552
      type: 'test'
      ...
    # Subtest: /?x=1&y=2
    ok 3 - /?x=1&y=2
      ---
      duration_ms: 1.285589
      type: 'test'
      ...
    # Subtest: /app.js?v=2
    ok 4 - /app.js?v=2
      ---
      duration_ms: 1.181863
      type: 'test'
      ...
    # Subtest: /style.css?v=2
    ok 5 - /style.css?v=2
      ---
      duration_ms: 0.99243
      type: 'test'
      ...
    # Subtest: /model.js?v=2
    ok 6 - /model.js?v=2
      ---
      duration_ms: 1.174538
      type: 'test'
      ...
    # Subtest: reject /server.mjs?x=1
    ok 7 - reject /server.mjs?x=1
      ---
      duration_ms: 1.247021
      type: 'test'
      ...
    # Subtest: reject /missing?x=1
    ok 8 - reject /missing?x=1
      ---
      duration_ms: 1.96629
      type: 'test'
      ...
    # Subtest: reject /../server.mjs
    ok 9 - reject /../server.mjs
      ---
      duration_ms: 1.450276
      type: 'test'
      ...
    # Subtest: reject /%2e%2e/server.mjs
    ok 10 - reject /%2e%2e/server.mjs
      ---
      duration_ms: 1.27279
      type: 'test'
      ...
    # Subtest: reject POST
    ok 11 - reject POST
      ---
      duration_ms: 1.518879
      type: 'test'
      ...
    1..11
ok 18 - server routes ignore queries while preserving the allowlist
  ---
  duration_ms: 77.23216
  type: 'test'
  ...
1..18
# tests 29
# suites 0
# pass 29
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 196.107962

```
