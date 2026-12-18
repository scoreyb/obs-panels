# OBS Panels user guide

Setting up OBS is covered in the [README](../README.md). This guide covers using the dock and the design editor.

## The dock

- **+ From preset** adds a panel from one of the built-in looks or from your own saved designs. The bottom of the sheet adds
  **groups**: several panels that sit relative to each other, such as the *News stack*.
- The **LIVE / OFF** switch on each panel shows or hides it on stream.
- **Next cue** takes the next panel in the rundown live and hides the others.
- **Clear all** hides everything.
- The **padlock** locks a panel, such as a ticker or a clock. Next cue and Clear all then skip it, so it stays on screen while you step
  through the rest.
- **Drag** a panel by its number to reorder the rundown. **Esc** cancels the drag.
- Click a panel to edit its text, change its look, set **auto-hide**, duplicate, reorder or delete it.
- **Undo** and **Redo** are at the top of the dock, and also work with Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z. The dock and the editor each
  have their own history.
- While the view is playing a transition, the panel says *Coming on…* or *Leaving…*. The view always lets an outgoing panel finish
  leaving before the next one comes on.
- A ticker's headlines are **entries**: a text box and an on/off switch each. New entries start switched off.
  - The ticker feeds its entries in one at a time at the right-hand edge. An edit, an entry you switch on and a change of order all
    arrive with the next entry fed in.
  - Text already on screen never changes.
  - Each entry says *On air*, *Queued · next pass* or *Off*.
- *Import / export* backs up all panels and designs as JSON and imports them again.
- Panels are saved automatically. The view keeps showing the last state even when the dock is closed.
- If the dock shows **View not responding**, the view isn't loaded, or the pages come from different places. See the README.

## The design editor

Open it with **Edit design** on a panel, or **Design editor** at the bottom of the dock.

- **The tabs:**
  - **Style:** backgrounds: solid, gradient, glass, image, SVG shape, animated SVG or GIF.
  - **Shape:** size, corner rounding and borders.
  - **Text:** fonts.
  - **Layout:** placement. You can also drag the panel on the preview.
  - **Motion:** in and out animations.
- **Saving:**
  - **Save design** saves your own design and updates every panel that uses it.
  - Saving a built-in look makes your own copy and asks which panels should use it.
  - **Duplicate design** makes a copy that only the panel you came from uses.
  - **Export .obspanel** writes the design to a file you can import elsewhere.
- **Undo** and **Redo** are in the header. Typing in a text box keeps the normal text undo.
- **Fields** (the *Fields* tab) are settings such as a number, duration, choice or toggle. They appear under *Settings* on each panel in
  the dock. Use them in text as `{name}`, or formatted as in `{name|mm:ss}` or `{name|upper}`.
- **Tools** (countdown, clock, rotate, counter…) add live values. A tool setting marked **Set on dock** is filled in per panel on the
  dock. **States** change the text, or hide the panel, while a condition such as `clock.done` holds.

### Groups

Groups are panels that sit relative to each other. Open one from **Groups** in the editor's left-hand list, or start one with
**+ New group** or **Make group**.

- **Members:** each panel in a group is a member, shown as a chip above the preview.
  - Click a chip, or click a member's dimmed **ghost** on the preview, to edit that member.
  - **+ Add member** adds a member. The **⋯** menu on a member renames, moves or removes it.
- **Attaching:** a member can be attached above, below, left or right of another one, a fixed gap apart. If the one underneath grows,
  the others follow.
  - Drag a member until its edge meets a ghost to attach it.
  - The *Layout* tab sets the target, side, alignment and gap. *Detach* keeps the current position.
  - A hidden member takes up no space, so the others close up.
- **Slots:** members with the same **slot**, set in the *Group* tab, replace each other on air. Taking one live takes the other off.
  A locked panel keeps its slot.
- **Start from:** picking a look or design under *Start from* leaves the group and opens that design on its own.

## More documentation

- [Placeholders and tools](PLACEHOLDERS_AND_TOOLS.md) lists every placeholder, tool setting and value, and every format: numbers,
  durations, date and time patterns such as `{clock.date|dd/mm/yyyy}`, and text case.
- [Designing with an AI assistant](AI_DESIGN_SKILL.md) is a ready-made skill or system prompt.
  1. Give it to an assistant and describe the look you want.
  2. In the design editor, choose *Import .obspanel…* and import the `.obspanel` JSON it returns.
