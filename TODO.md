# TODO

## Hotkeys and external control (idea 5, not started)

Goal: trigger panels without clicking in the dock (OBS hotkeys, Stream Deck, scripts).

The existing `lower-thirds_hotkeys.lua` was written for an older version of this project: it
references a fixed set of numbered switches and slots, and has no link to the v2 state model.
It should be replaced rather than updated.

Options to evaluate:

1. **obs-websocket (built into OBS 28+)** - a script can send commands to the view browser source
   (e.g. via `CallVendorRequest` / hotkey-bound script); the simplest robust route to OBS-native
   hotkeys. Needs a defined set of commands (see below).
2. **JS API from the view (`window.obsstudio`)** - only available inside browser *sources*, not docks.
   Useful for the view to react to scene changes (e.g. hide panels when a scene is left).
3. **Local HTTP/WebSocket relay** (tiny node script) so a Stream Deck or `curl` can send commands.
   Adds an install step, so keep optional.
4. **Keyboard shortcuts in the dock** - only work while the dock has focus; weakest option.

Command set to expose, whatever the transport (the store already supports all of these as
mutations, see `src/config/main.js`): show/hide/toggle a panel by id, name or index, hide all,
cue next / previous, set a text field (e.g. change a lower third's title from a script).

Prerequisite: give panels a stable, user-editable `name` (the model has ids; the card label is
derived from the title today).

## Other ideas

- Drag-and-drop reordering in the dock (currently up/down buttons).
- Migrate data from v1 (`panels` / `panelCount` localStorage keys); v2 starts empty.
- Per-scene panel sets.
- Verify behaviour on OBS 33 / CEF 150 on Windows and macOS (only Chromium on Linux tested so far).
