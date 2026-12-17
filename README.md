# OBS Panels
Overlays and lower thirds content for OBS live streams

OBS Panels provides highly customisable overlays for your content. Use them to show the names of your speakers, or to provide context
in the action.

(coming soon) Use overlays to show more content, such as titles, paragraphs, bullet points, images etc.

![OBS Panels example](docs/overview.png?raw=true)

# Installation
OBS Panels is a set of static pages: a **control dock** (`config.html`), a **design editor**
(`editor.html`) and a **view** (`view.html`) that you add as a browser source. They talk to each other through the browser's shared storage, so
**both must be loaded from the same origin** (the same host, or the same local folder).

## Local (recommended)
Download `obs-panels.zip` from the releases tab (or the latest build artifact from the Actions tab)
and extract it somewhere permanent, e.g. `~/OBS-Panels`.

1. Dock: *View > Docks > Custom Browser Docks*. Name it e.g. "OBS Panels" and set the URL to
   `file:///path/to/OBS-Panels/config.html`.
2. View: *Sources > Add > Browser*. Tick **Local file** and choose `view.html`
   (or use the `file:///` URL). Set width/height to your canvas (e.g. 1920 x 1080).
   Untick *Shutdown source when not visible* and *Refresh browser when scene becomes active*.
3. Make sure the browser source is at the top of the source list.
4. Optional: add `editor.html` as a second Custom Browser Dock, or open it from the dock's
   *Design editor* button in a normal browser loaded from the same folder.

The dock shows nothing in its header while the view is connected. If it shows
**View not responding**, the view isn't loaded, or the two pages come from different origins.

On Linux, browser docks are not available under Wayland; run OBS under X11 (XWayland).

# Using it
- **+ From preset** adds a panel from one of nine looks (Classic, Classic outline, Ribbon, Glass,
  Neon loop, Ticker, Badge, Blob card, Texture) or from your own saved designs.
- The **LIVE / OFF** switch on each panel shows or hides it on stream. **Next cue** takes the next
  panel in the rundown live and hides the others; **Clear all** hides everything.
- Click a panel to edit its text, change its look, set **auto-hide**, duplicate, reorder or delete it.
- **Edit design** opens the design editor: backgrounds (solid, gradient, glass, image, SVG shape,
  animated SVG, GIF), size and corner rounding, borders, placement (drag on the preview or pick an
  anchor), fonts and in/out animation. **Save design** updates the panel; **Save as preset** adds
  it to your library; **Export .obspanel** saves a design to a file you can import elsewhere.
- A design can declare **fields** (design editor, *Fields* tab): settings such as a number, duration, choice or toggle that show up
  under *Settings* on each panel in the dock. Use them in text as `{name}` (or `{name|mm:ss}`, `{name|upper}`...).
- *Tools* (countdown, rotate, counter...) add live values; a tool setting marked **Set on dock** in the editor (a rotate tool's items, a countdown's length) is filled in per panel on the dock. *States* change the text (or hide the panel) while a condition such as `clock.done` holds.
- **Groups** (*+ From preset*, bottom of the sheet) add several panels at once that sit relative to each other, like the *News stack*: a
  ticker, a name box stacked on it and a LIVE tag stacked on that. A panel can be **attached** to another one (above, below, left or
  right of it, a fixed gap apart, lined up at its start, centre or end), so if the one underneath gets taller the others follow. In the
  design editor, switch on **Ghosts** (the other panels of the group, shown dimmed) and drag a panel so its edge meets a ghost's
  opposite edge to attach it; the Layout tab's *Attached to* section sets the target, side, alignment and gap, and *Detach* keeps the
  position. Saved groups are under *Your groups* in the editor, where *Save design* saves the whole group. Groups export as `.obspanel` files too.
- A ticker's headlines are **entries** in the dock (a text box and an on/off switch each; new ones start off). Edits only reach the
  screen when the ticker's current loop wraps, so the scroll never jumps while you type; each row says *On air*, *Queued · next loop* or *Off*.
- *Import / export* backs up all panels and designs as JSON and imports them again.
- [docs/PLACEHOLDERS_AND_TOOLS.md](docs/PLACEHOLDERS_AND_TOOLS.md) lists every placeholder, tool setting and value, and all
  formats: numbers, durations, date and time patterns such as `{clock.date|dd/mm/yyyy}`, and text case.

## Designing with an AI assistant
[docs/AI_DESIGN_SKILL.md](docs/AI_DESIGN_SKILL.md) is a ready-made skill / system prompt for an AI
assistant. Give it to the assistant, describe the look you want, and import the `.obspanel` JSON it
returns in the design editor (*Import .obspanel...*). It documents every design option and includes
worked examples, so the assistant needs no access to this code.
- Panels are saved automatically. The view keeps showing the last state even when the dock is closed.

# Development
Vue 3 + TypeScript (strict) + Vite + SCSS. Needs Node 20 or newer.
```bash
npm install
npm test            # unit tests (Vitest)
npm run typecheck   # vue-tsc for the app and the tests
npm run build       # type-check, then one self-contained html per page in dist/
npm run watch       # Vite dev server at http://127.0.0.1:8080/config.html, /editor.html, /view.html and /demo.html (all presets)
npm run test:visual # builds, then compares the screenshots with tests/visual/__screenshots__ (see tests/visual/README.md)
```
`npm run build` writes `config.html`, `editor.html`, `view.html` and `demo.html` to `dist/`. Each is a single file with its script,
styles and fonts inlined (`vite-plugin-singlefile`), so it also works from `file://` in OBS.

Source layout (every file exports exactly one thing and is named after it; folders are namespaces):
- `src/shared/` - the data model with no DOM: `design/`, `params/`, `template/`, `model/`, `presets/`, `slice/`, `svg/`, `designfile/`, `cue/`, and `sync/` (state store and transport).
- `src/tools/` - the built-in tools (countdown, clock, counter...), one folder each.
- `src/view/` - the view (browser source) as Vue components. `PanelRender` is the reusable panel renderer.
- `src/pages/` - the html and entry point of each page. `src/styles/` - SCSS tokens, mixins and fonts.
- `src/dock/` - the control dock (config.html) as Vue components, composables, state mutations and sheets; `src/demo/` - the preset demo page.
- `src/editor/` - the design editor (editor.html): `components/` (app, header), `rail/`, `stage/` (preview, drag, guides), `toolbar/` (floating style toolbar), `inspector/` (tabs and controls), `fields/` (the Fields tab), `timeline/`, `sheets/`, `snap/` (pure snapping), `model/` (pure helpers), `composables/` (the draft and its store).

GitHub Actions type-checks, tests and builds `dist/` on every push and attaches `obs-panels.zip` to releases when a `v*` tag is pushed.
Planned work is in [TODO.md](TODO.md).

# Need more docs?
If you need more help, please just make an issue, or drop us a line at info@fjord-online.com. This is a new project - no question is too silly!

# Contributing
Contributions are welcome. Please consult the issues tab for improvements and fixes which are in progress.

If your issue/new feature is not listed, please make an issue, or even better make a pull request!

# License
Anyone can use, share, fork. May be used in commercial live streams or recordings, but this may not be embedded or used in any commercial product offering - i.e. no resale of the features or code offered here. Share alike license.
