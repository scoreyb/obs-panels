# OBS Panels
Lower thirds, tickers and other overlays for OBS live streams. You run them from a dock inside OBS and design them in a built-in
editor.

![The view: a name box, a LIVE tag and a news ticker over the stream](docs/screenshots/viewer.png)

| The dock | The design editor |
|---|---|
| ![The dock: the on-air bar and the rundown of panels](docs/screenshots/dock.png) | ![The design editor, editing the News stack group](docs/screenshots/editor.png) |

OBS Panels is three pages:

| Page | Role | How it goes into OBS |
|---|---|---|
| `view.html` | What viewers see | A **browser source** in your scenes |
| `config.html` | The dock you run the show from | A **custom browser dock** |
| `editor.html` | The design editor | A **custom browser dock** |

The pages talk to each other through the browser's storage, so **all three must run inside OBS and be loaded from the same
folder**. A copy of the editor or the dock open in an ordinary web browser can't reach your OBS panels.

# Setting up OBS
Download `obs-panels.zip` from the releases tab and extract it somewhere permanent, such as `~/OBS-Panels`.

## 1. Add the view as a browser source, above your video
> [!IMPORTANT]
> The overlays only show if the browser source is **above every video layer** (cameras, screen captures, media) in the
> scene's *Sources* list. In OBS the source at the top of the list is drawn on top. If the browser source sits below a camera,
> the panels play behind the video and nobody sees them.

1. In the **Sources** panel of your scene, click **+** and choose **Browser**. Name it "OBS Panels".
2. Tick **Local file** and choose `view.html` from the folder you extracted.
3. Set **Width** and **Height** to your canvas size, for example 1920 × 1080. Other sizes and aspect ratios work too: panels follow
   the real edges.
4. Untick **Shutdown source when not visible** and **Refresh browser when scene becomes active**.
5. Click **OK**.
6. Move the source to the **top** of the Sources list: drag it there, or select it and click the **up arrow** under the list until
   it is first.
7. Repeat for every scene that should show overlays. To add the same source to another scene, use **+ → Browser → Add Existing**.
   Each scene then shares one view, and its panels stay in step. In each scene, move it to the top again.

## 2. Add the dock
1. Open **Docks → Custom Browser Docks…**. In OBS versions before 30 this is **View → Docks → Custom Browser Docks…**.
2. Add a dock named "OBS Panels" with the URL `file:///path/to/OBS-Panels/config.html`. Use the folder you extracted.
3. Click **Apply**, then drag the dock wherever you want it in the OBS window.

The dock's header is empty while the view is connected. If it shows **View not responding**, the browser source isn't loaded, or
the dock and the view come from different folders.

## 3. Open the design editor
The editor needs more room than a dock, so add it as its own browser dock and float it as a large window:

1. In **Docks → Custom Browser Docks…**, add a second dock named "Panel editor" with the URL
   `file:///path/to/OBS-Panels/editor.html`.
2. Click **Apply**. Use the float button in the dock's title bar to pop it out, then resize it. At least 1440 × 900 is best.
3. Close it when you're done and reopen it from the **Docks** menu.

You can also skip the second dock. The **Edit design** and **Design editor** buttons turn the dock itself into the editor, and
**‹ Dock** at its top left switches back. That works in a small space, but a separate floating editor is easier to work in.

On Linux, browser docks aren't available under Wayland. Run OBS under X11 (XWayland).

# Using it
- [User guide](docs/USER_GUIDE.md): running the show from the dock, designing panels and groups.
- [Placeholders and tools](docs/PLACEHOLDERS_AND_TOOLS.md): every `{placeholder}`, tool and format.
- [Designing with an AI assistant](docs/AI_DESIGN_SKILL.md): a ready-made prompt that writes designs you can import.

# Development
Vue 3 + TypeScript + Vite + SCSS. You need Node 20 or newer.
```bash
npm install
npm test            # unit tests
npm run typecheck
npm run build       # one self-contained html per page in dist/, works from file://
npm run watch       # dev server at http://127.0.0.1:8080/config.html (also /editor.html, /view.html and /demo.html)
npm run test:browser # behaviour tests in a real browser (see tests/browser/README.md)
npm run screenshots # refreshes the README screenshots in docs/screenshots/
```
How the view schedules transitions and the ticker is described in [docs/architecture/view-transitions.md](docs/architecture/view-transitions.md).
GitHub Actions builds and tests every push, and attaches `obs-panels.zip` to releases when a `v*` tag is pushed.

# Contributing
Contributions are welcome. Please check the issues tab for work in progress, and open an issue or a pull request for anything
that isn't listed. This is a new project: no question is too silly.

# License
Anyone can use, share and fork this project. It may be used in commercial live streams and recordings. It may not be embedded in,
or resold as part of, a commercial product. Share alike.
