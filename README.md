# OBS Panels
Overlays and lower thirds content for OBS live streams

OBS Panels provides highly customisable overlays for your content. Use them to show the names of your speakers, or to provide context
in the action.

(coming soon) Use overlays to show more content, such as titles, paragraphs, bullet points, images etc.

![OBS Panels example](docs/overview.png?raw=true)

# Installation
OBS Panels is two static pages: a **control dock** (`config.html`) and a **view** (`view.html`) that
you add as a browser source. They talk to each other through the browser's shared storage, so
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

The dock shows **view connected** in the top right when the two are talking. If it says
**no view detected**, the two pages are probably loaded from different origins.

On Linux, browser docks are not available under Wayland; run OBS under X11 (XWayland).

# Using it
- **Add panel** with one of four types: lower third, text block, bullet list or image.
- The **Live** switch shows/hides a panel on stream; panels animate in and out (slide, fade, zoom).
- **Auto-hide** removes a panel again after N seconds.
- **Next ▶** works through the list as a cue list: show the next panel, hide the others.
- Images can be picked from disk (stored inside the saved state) or loaded from a URL.
- *Backup, import & reset* exports your panels as JSON text and imports them again.
- Panels are saved automatically. The view keeps showing the last state even when the dock is closed.

# Development
```bash
npm install
npm test          # unit tests
npm run build     # static files into dist/
npm run watch     # dev server at http://localhost:8080/config.html and /view.html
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
