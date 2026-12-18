# Browser tests

Behaviour tests that drive the built pages (`dist/`) in Chromium with Playwright. They check what pixels can't, such as the
order and timing of transitions, the ticker never changing text on screen, and what the dock and editor write to the shared state.
There are no screenshot comparisons.

## Run
```bash
npm run test:browser   # builds dist/, then runs every spec here
npx playwright test tests/browser/ticker.spec.ts   # one spec against the current dist/ (no build)
```
You need the Playwright Chromium build (`npx playwright install chromium`).

A small static server (`serve.mjs`, port 8097) serves `dist/`, and the config starts it. It is separate from any dev server.

## Setup
- **Isolation:** every test gets a fresh browser context with its own localStorage, so no real user data is touched.
- **State:** `helpers.ts: open` seeds the state into `obsPanels.state.v1` before page scripts run. `Math.random` is seeded.
  The timezone is UTC and the locale is en-US.
- **Fake clock:** most specs install `page.clock`, paused at 2026-03-14T12:00:00Z. Time then only advances through `settle()`.
- **Real timers:** `transitions.spec.ts` and `ticker.spec.ts` use real timers with a per-frame sampler (`sampler.ts`), because
  they check what happens frame by frame.
- **Backdrop:** `view.html` is transparent in OBS, so specs that look at it paint a backdrop behind it (`BACKDROP`).

## Fixtures (`fixtures/`)
- `dock.json`: 7 panels (3 live), with fields, a countdown and a counter on the Neon panel, and 2 saved designs.
- `presets.json`: the built-in presets as hidden panels.
- `view-news-stack.json`: the News stack group as three live panels of one group instance.
- `editor-group.json`: the same panels hidden, plus the saved group `gnews`.

The README screenshots (`npm run screenshots`, `scripts/readme-screenshots.spec.ts`) reuse these fixtures and helpers.
