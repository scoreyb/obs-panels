# Visual regression tests

Pixel baselines of the app as built from the v2-rewrite code (47 shots), so a rewrite can be checked mechanically.

## Run
```bash
npm run test:visual           # builds dist/ then compares against __screenshots__/
npm run test:visual:update    # re-records baselines (and regenerates contact-sheet.html)
npm run test:visual:sheet     # only regenerate contact-sheet.html
```
Needs the Playwright chromium build already in `~/.cache/ms-playwright` (`@playwright/test` is pinned to 1.63.0 = chromium-1243).
A tiny static server (`serve.mjs`, port 8097) serves `dist/` and is started by the config. It is separate from any dev server on 8099.
`npm run test:visual` runs `npm run build` first; if the new app builds elsewhere, point `serve.mjs` at it (`root` constant) and drop the build step.
Open `contact-sheet.html` to review all baselines. Failures write actual/expected/diff to `test-results/`.

## Determinism
- Every test is a fresh browser context (isolated localStorage), served over http, so no real user data is touched.
- State is seeded with `addInitScript` into `obsPanels.state.v1` before page scripts run (`helpers.ts: open`).
- `Math.random` is replaced by a seeded PRNG. Timezone UTC, locale en-US, deviceScaleFactor 1.
- `page.clock` is installed and paused at 2026-03-14T12:00:00Z. Timers (dock tick, fit rAF, countdown) only advance via `settle()`, so countdown text is identical every run. Panels with `shownAt` 60 s before then show "08:58"-style readouts.
- Finite WAAPI animations are finished in `settle()`; infinite loops (neon dash, ticker, scroll) are reset to their initial frame by Playwright's `animations: 'disabled'`. `reducedMotion` is not set.
- Tolerance: `maxDiffPixelRatio 0.002`. Nothing is masked.
- view.html is transparent in OBS, so the tests paint a fixed gradient behind it (test-only CSS).

## Fixtures (`fixtures/`, frozen JSON, already normalised)
- `dock.json`: 7 panels. Classic (live), Ribbon, Glass (live), Neon (live; design params topic/minutes/mood/big, a countdown tool `cd` and a counter tool `votes`, count 3, text uses `{cd.remaining|mm:ss}`), Ticker, Badge, and "Outline Overflowing" (clip, long text: shows the overflow warning badge). Library: 2 saved designs. Cue 1.
- `presets.json`: the nine built-in presets as hidden panels; specs switch one (or all) live.
- `view-sizes.json`: classic (bottom left), glass (top right) and ticker live, for the non-16:9 view shots (`view-size-tall` 1100x950, `view-size-ultrawide` 2560x800).
- `view-fullframe|overflow-shrink|overflow-clip|overflow-scroll|countdown.json`: single live panels for those cases.
- `editor-slice.json`: one panel with a custom SVG background and fit "slice" (so slice guides show).

- `view-news-stack.json`: the News stack preset group as three live panels of one group instance (ticker, name box, tag). `editor-group.json`: the same panels hidden, plus the saved group `gnews` (the editor opens `?panel=pnews-name` or `?group=gnews`).

## Specs
- `dock.spec.ts` (420x1000): default, expanded cards (neon with Settings+Counters, classic, ticker, badge), Live filter, preset sheet, import/export sheet, empty, link-failed ("View not responding", deterministic because no view is open).
- `view.spec.ts` (1920x1080): 9 presets, all live together, fullframe, overflow shrink/clip/scroll, countdown text; plus two other window sizes.
- `editor.spec.ts` (1440x950): default, tabs Style/Shape/Text/Layout/Motion, Fields (param + tool), toolbar for Panel and Title, stress test, slice guides, import dialog, a panel opened with `?panel=`, ticker layout tab.
- `groups.spec.ts`: the News stack in the view at 1920x1080 and 2560x800 (the ticker spans the real width, the boxes follow its top), the editor with ghosts on, and a saved group open in the editor.
- `groups-dock.spec.ts` (420x1000): adding a group from the preset sheet, the group chips and "attached to" lines, changing the look keeps the attachment, duplicating a member and deleting a target convert to absolute positions.
- `groups-drag.spec.ts`: dragging against a ghost attaches (Shift does not), the gap can be typed, saving groups both dock panels, Detach. (Ghosts of other dock panels are offered with `?ghosts=1`.)
- `groups-live.spec.ts`: a taller ticker (Shape tab height) pushes the stacked boxes up in a view open in another page.
- `ticker.spec.ts`: real timers; editing and adding ticker entries in the dock does not touch the running track until its loop wraps (same element, animation not reset), then the next loop plays them; the dock statuses go Queued, then On air.
- `demo.spec.ts` (1440x900): demo.html, full page.

## Rule for the Vue rewrite
The rewrite must pass `npm run test:visual` **without updating snapshots**. Do not run `test:visual:update` to make a failure go away. If a difference is intentional, get it approved, then re-record in a separate commit that explains the change.
The specs rely on these selectors, which the rewrite should keep (or the specs need an equivalent mapping): `.card[data-id]`, `.card-main`, `#tab-<id>`, `#stress-toggle`, `.estage .panel`, `.title`, `.panel`, and the accessible button names (`+ From preset`, `Import / export`, `Live`, `Import .obspanel…`). Output files must stay `config.html`, `editor.html`, `view.html`, `demo.html` in the served root, and localStorage key `obsPanels.state.v1` keeps its format.
