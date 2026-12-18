# View transitions and the ticker stream

This describes how the view (`view.html`) turns state changes into what viewers see. It replaces two older pieces:

- **The group-only sequencer.** It ordered animations only for panels in a group. Ungrouped panels animated as soon as
  the state changed, so Next cue played the outgoing and incoming animations at the same time.
- **The two-half marquee ticker.** It swapped its content at the loop seam. The seam is on screen, so visible text
  changed in front of viewers.

## Principles

1. **The shared state says what should be on air. The view decides how to get there.** The dock and editor only write
   the state they want, such as `display: true/false`, content and designs. They never time animations. This keeps
   reloads, several docks and OBS restarts simple: a freshly loaded view shows the current state straight away.
2. **One director per view orders every transition.** No component starts a show/hide animation on its own initiative.
3. **What viewers can see never changes abruptly.** Text that is on screen is only changed through a planned transition,
   or in place for live values such as a clock.
4. **Planning is pure. Playing is separate.** The planner turns (what is on screen, what is wanted) into steps and is
   unit-tested without a browser. The director plays the steps and is tested with a fake clock and a fake player.

## The model

### Presented state (owned by the view)

For each panel the view tracks what is on screen, which is separate from what the state wants:

| Phase | Meaning |
|---|---|
| `off` | Not visible. Laid out invisibly if other panels attach to it, at zero size when collapsed |
| `entering` | Its entrance animation is playing |
| `on` | Fully visible |
| `exiting` | Its exit animation is playing |

The view also keeps one layout: each group member's collapsed flag and placement.

### Wanted state (derived from the shared state)

A panel is wanted on air when `display` is true and no matching state has `hide: true`. A state with `hide: true` is
evaluated on each tick and is treated exactly like the dock switching the panel off.

### Changes are batches

Every change the view receives is one batch: a store revision, an auto-hide timer firing, or a state's `hide` flipping.
The dock already writes Next cue, Clear all and slot swaps as one revision, so their parts arrive together.

## The plan

For each batch the planner compares the presented state with the wanted state for **all** panels and returns phases that
run one after another:

1. **Exit:** every panel that is on screen but no longer wanted plays its exit. These play in parallel.
2. **Layout:** group layout changes glide over 300 ms. This covers members collapsing behind panels that left, and
   making room for panels about to arrive. The phase is skipped when nothing moves.
3. **Enter:** every panel that is wanted but not on screen plays its entrance. These play in parallel.

Empty phases are dropped. As a result:

- **Next cue:** the outgoing panel finishes leaving before the next one starts.
- **Slot swaps:** the same order, plus a glide only if the size changes.
- **Hiding a stacked member:** the others close up after it has left.
- **Showing a stacked member:** the others make room first.
- **Clear all:** everything leaves together.

`slot` exclusivity is applied to the wanted state before planning. The dock already takes slot-mates off air in the same
revision, and the view enforces it again, so a state written by an older dock can't show two members of one slot.

### Interruptions

A new batch can arrive while a plan is still playing. The director then:

- **Re-plans** from the presented state at that moment. Queued steps of the old plan are dropped.
- **Lets a running exit finish**, unless the new batch wants that panel back. In that case the exit is reversed from
  wherever it has reached, back to `on`.
- **Turns a running entrance around** when the new batch no longer wants that panel. The exit plays from the panel's
  current animated position, with no jump. The new plan waits for it like any other exit.
- **Never leaves a panel half-shown.** Every step resolves when its animation finishes, or after its duration plus
  150 ms if the animation never reports back. That can happen when the page is hidden and the browser stops running
  animations.

### Instant cases

The director applies the wanted state with no animation and no waiting when:

- the view first loads
- the user has reduced motion turned on
- a panel's animation duration is 0

## Ticker as a stream

The ticker becomes a **conveyor** rather than a looping copy:

- **Segments:** the track holds segments, one rendered entry each, laid out left to right. One clock moves them all at
  `tickerSpeed` px/s, derived from elapsed time, so the position is deterministic and survives slow frames.
- **Appending:** when the right edge of the last segment is within max(100 px, 1.5 s × speed) of the right edge of the
  visible area, the next entry is appended. (A whole frame width of look-ahead would hold an edit back for 30 s or more
  at the default speed, which is no better than waiting for a loop.)
- **Choosing the next entry:** a **playlist cursor** walks the enabled entries in order and wraps to the first. It reads
  the entries at the moment it appends. Edits, entries switched on or off, new entries and reordering therefore take
  effect at the next append, never on a segment already rendered.
- **Removing:** a segment is removed once its right edge passes the left edge of the visible area.
- **No restarts:** segments are never re-rendered with different text. Placeholders inside a segment, such as a clock,
  still update in place.
- **Speed changes:** these change the speed from that moment on. Segments keep their positions, so there is no jump.
- **Starting up:** when the ticker first goes on air the track starts empty at the right edge. The label is visible and
  the items flow in. Static renders (thumbnails, screenshots) and a ticker with looping turned off start full. A design
  option to start a live ticker full is not built yet.
- **No entries:** with no enabled entries the track drains and stays empty until one is switched on.

Each entry's status, as the view reports it back to the dock:

| Status | Meaning |
|---|---|
| **On air** | A segment showing this text is on screen |
| **Queued · next pass** | Enabled, or edited, and waiting for the cursor |
| **Off** | Disabled |

An edited entry is On air with its old text while a segment shows it, and Queued for its new text.

## Feedback to the dock

The view already answers pings. It also publishes each panel's presented phase and the ticker entry statuses. While a
transition plays, a dock card can show "Leaving…" or "Coming on…" next to its Live button, so the operator can see why
the next panel hasn't appeared yet.

## Testing

- **Planner (pure):**
  - Next cue, Clear all, slot swaps and collapse/expand chains.
  - States with `hide: true` and auto-hide.
  - Every interruption case.
- **Director:** a fake clock and a fake player check step order, waiting, reversal, turned-around entrances and timeouts.
- **Ticker model (pure):** segment positions over time, append and remove points, the cursor taking edits only at
  append time, speed changes and the empty playlist.
- **Browser checks:** sample every animation frame and assert that:
  - after Next cue, the incoming panel stays invisible until the outgoing one is gone
  - after a ticker edit, no segment's text ever changes while it exists, and the new text arrives only from the
    right-hand edge
