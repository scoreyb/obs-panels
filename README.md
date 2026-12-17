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
- *Import / export* backs up all panels and designs as JSON and imports them again.

## Designing with an AI assistant
[docs/AI_DESIGN_SKILL.md](docs/AI_DESIGN_SKILL.md) is a ready-made skill / system prompt for an AI
assistant. Give it to the assistant, describe the look you want, and import the `.obspanel` JSON it
returns in the design editor (*Import .obspanel...*). It documents every design option and includes
worked examples, so the assistant needs no access to this code.
- Panels are saved automatically. The view keeps showing the last state even when the dock is closed.

# Development
```bash
npm install
npm test          # unit tests
npm run build     # static files into dist/
npm run watch     # dev server at http://localhost:8080/config.html, /editor.html, /view.html and /demo.html (all presets)
```
Source is in `src/`; `build.mjs` bundles it into plain scripts (no ES modules, so `file://` works).
GitHub Actions builds `dist/` on every push and attaches `obs-panels.zip` to releases when a `v*` tag is pushed.
Planned work is in [TODO.md](TODO.md).

# Need more docs?
If you need more help, please just make an issue, or drop us a line at info@fjord-online.com. This is a new project - no question is too silly!

# Contributing
Contributions are welcome. Please consult the issues tab for improvements and fixes which are in progress.

If your issue/new feature is not listed, please make an issue, or even better make a pull request!

# License
Anyone can use, share, fork. May be used in commercial live streams or recordings, but this may not be embedded or used in any commercial product offering - i.e. no resale of the features or code offered here. Share alike license.
