# Placeholders, fields and tools

This is the reference for everything you can put inside `{ }` in panel text, the settings each tool accepts and the
values it gives, and every formatting option. For how to build whole designs, see
[AI_DESIGN_SKILL.md](AI_DESIGN_SKILL.md).

## Placeholders

Any panel text can contain placeholders. That covers the title, subtitle, lines, bullets, ticker entries, the badge text
and the text a state sets.

| Write | You get |
|---|---|
| `{name}` | The value called `name`, in its default format |
| `{name\|format}` | The same value in the format you give (see [Formats](#formats)) |
| `{{` and `}}` | A literal `{` or `}` |

- **Names:**
  - A field's name is its id, such as `{minutes}`.
  - A tool value is the tool's id, a dot, then the value name, such as `{clock.time}` or `{timer.remaining}`.
  - Names start with a letter and may use letters, digits and `_`.
- **Unknown names show nothing** in the view. The editor flags them with a warning, so a typo is easy to spot.
- **Malformed placeholders stay as plain text.** An unclosed `{`, or a format with characters a format can't contain,
  is shown exactly as typed.
- **The result is always plain text.** Placeholders can never insert HTML.
- **Placeholders update live.** Tool values such as a clock or countdown refresh in place every tick, without
  restarting the panel's animations.

## Fields

Fields are a design's own settings, filled in per panel on the dock under **Settings**. Use them in text as `{id}`.

| Type | What the dock shows | `{id}` shows | Notes |
|---|---|---|---|
| `text` | A text box | The text | |
| `number` | A number box with an optional unit and range | The number, up to 6 decimals | Takes number formats |
| `duration` | A text box | `mm:ss`, or `h:mm:ss` from one hour | Takes duration formats. See [Typing a duration](#typing-a-duration) |
| `choice` | A drop-down | The option's **label** | `{id\|value}` gives the stored value instead |
| `toggle` | A checkbox | `yes` or `no` | Can be a state condition (`showClock`, `!showClock`) |
| `list` | A box with one item per line | The items joined with `, ` | Can feed a tool's `items` (see below) |
| `colour` | A colour picker | The hex colour, e.g. `#f5b947` | |

### Fields inside tool settings

A tool setting can use fields:

- A setting written as text can include placeholders, such as a countdown duration of `{minutes}m`.
- A setting whose value is exactly `{id}` takes that field's raw value. This works for every type, including lists:
  a rotate tool with `items` set to `{headlines}` uses the `headlines` list field.

### Typing a duration

Duration fields and duration tool settings accept:

| Input | Means |
|---|---|
| `90` | 90 seconds (a bare number is seconds) |
| `90s`, `90 sec`, `90 seconds` | 90 seconds |
| `10m`, `10 min`, `10 minutes` | 10 minutes |
| `1h`, `1 hr`, `1 hour` | 1 hour |
| `1h30m`, `1h 30m 5s` | Combined units |
| `5:00` | 5 minutes (`mm:ss`) |
| `1:05:00` | 1 hour 5 minutes (`h:mm:ss`) |

## Tools

Tools are built into the app. A design switches them on and gives each one an id; you then use its values as
`{id.value}`. Tick **Set on dock** next to a tool setting in the editor to let each panel set that value on the dock
under **Tools**. The value in the editor is then the default.

"Shown" below means the moment the panel was last switched on in the dock. It is saved, so reloading the view doesn't
restart anything.

### Countdown (`countdown`)

| Setting | Type | Default | Meaning |
|---|---|---|---|
| `duration` | duration | `10m` | How long to count down, when it starts from shown. Up to 7 days |
| `start` | choice | `shown` | `shown`: count down from when the panel is shown. `time`: count down to a time of day |
| `target` | text | — | The time of day for `start: time`, as `HH:MM` in 24-hour time. It counts to the next time the clock reads that, so after midnight is fine |

| Value | Type | Default format | Example |
|---|---|---|---|
| `remaining` | duration | `time` | `{timer.remaining}` → 09:42, `{timer.remaining\|m}` → 10 |
| `elapsed` | duration | `time` | `{timer.elapsed\|s}` → 18 |
| `done` | yes/no | — | Use as a state condition: `timer.done` or `!timer.done` |

`remaining` rounds up to whole seconds, so it shows `00:00` only once the countdown is over.

### Count-up (`countup`)

| Setting | Type | Default | Meaning |
|---|---|---|---|
| `start` | choice | `shown` | Counts from when the panel is shown |

| Value | Type | Default format | Example |
|---|---|---|---|
| `elapsed` | duration | `time` | `{up.elapsed}` → 04:17, `{up.elapsed\|hh:mm:ss}` → 00:04:17 |

### Clock (`clock`)

| Setting | Type | Default | Meaning |
|---|---|---|---|
| `format` | choice | `24h` | `24h` or `12h`, for `time`'s default look |
| `seconds` | toggle | off | Show seconds in `time`'s default look |

| Value | Default look | Example with a pattern |
|---|---|---|
| `time` | The tool's format: `15:04`, `15:04:09`, `3:04 PM` or `3:04:09 PM` | `{clock.time\|hh:mm}` → 15:04 |
| `date` | The local long date, e.g. `Monday 7 December` | `{clock.date\|dd/mm/yyyy}` → 07/12/2026 |
| `now` | `2026-12-07 15:04` | `{clock.now\|ddd d mmm, h:mm am/pm}` → Mon 7 Dec, 3:04 pm |

All three are the same moment. Any of them accepts any [date and time pattern](#date-and-time-patterns), so pick
whichever name reads best in your text.

### Rotate (`rotate`)

Shows each item in turn, in order.

| Setting | Type | Default | Meaning |
|---|---|---|---|
| `items` | list | empty | The items, one per line. Empty lines are skipped |
| `every` | duration | `10s` | How long each item shows (1 second to 1 day) |

| Value | Type | Example |
|---|---|---|
| `item` | text | `{facts.item}` → the current item |
| `index` | number | `{facts.index}` → 2 (the first item is 1) |

### Random (`random`)

Shows a random item, changing on a timer, never the same item twice in a row.

| Setting | Type | Default | Meaning |
|---|---|---|---|
| `items` | list | empty | The items, one per line |
| `every` | duration | `10s` | How long each pick shows (1 second to 1 day) |

| Value | Type | Example |
|---|---|---|
| `item` | text | `{pick.item}` |

Reloading the view makes new picks.

### Counter (`counter`)

A number you change from the dock with **−**, **+** and **Reset**. The count is saved on the panel.

| Setting | Type | Default | Meaning |
|---|---|---|---|
| `start` | number | `0` | The starting value, and what Reset returns to |
| `step` | number | `1` | How much **−** and **+** change it (decimals allowed) |

| Value | Type | Example |
|---|---|---|
| `count` | number | `{votes.count}` → 12, `{score.count\|0.0}` → 12.5 |

## Formats

Put a format after `|`. A format that doesn't suit the value is ignored, and the value shows in its default format.

### Numbers

| Format | Example (value 3.14159) |
|---|---|
| none | 3.14159 (up to 6 decimals) |
| `0` | 3 |
| `0.0` | 3.1 |
| `0.00` (up to 6 zeros) | 3.14 |

### Durations

These apply to countdown and count-up values and to duration fields. Durations are seconds, rounded up to whole
seconds.

| Format | Example (1 h 2 min 5 s) | Example (95 s) |
|---|---|---|
| `time` (default) | 1:02:05 | 01:35 |
| `mm:ss` | 62:05 | 01:35 |
| `hh:mm:ss` | 01:02:05 | 00:01:35 |
| `m` (minutes, rounded up) | 63 | 2 |
| `s` (seconds) | 3725 | 95 |

### Date and time patterns

These apply to clock values. Pattern letters can be upper or lower case.

| Pattern | Gives | Example |
|---|---|---|
| `yyyy` | Year | 2026 |
| `yy` | Two-digit year | 26 |
| `mmmm` | Month name | December |
| `mmm` | Short month name | Dec |
| `mm` | Month, two digits | 12 |
| `m` | Month | 12 |
| `dddd` | Weekday name | Monday |
| `ddd` | Short weekday name | Mon |
| `dd` | Day of the month, two digits | 07 |
| `d` | Day of the month | 7 |
| `hh` | Hour, two digits | 15, or 03 with AM/PM |
| `h` | Hour | 15, or 3 with AM/PM |
| `mm`, `m` after an hour or before seconds | Minutes | 04 |
| `ss` | Seconds, two digits | 09 |
| `s` | Seconds | 9 |
| `AM/PM`, `am/pm` | Morning or afternoon, and a 12-hour clock | PM, pm |
| `A/P`, `a/p` | The same, one letter | P, p |
| `"text"` | Literal words | `"at"` → at |
| `\x` | One literal character | `\h` → h |

- **Minutes or month:** `mm` and `m` mean **minutes** straight after an hour (`hh:mm`) or straight before seconds
  (`mm:ss`). Anywhere else they mean the **month**. So `dd:mm:yyyy` is a date and `hh:mm` is a time.
- **12 or 24 hours:** hours are 24-hour unless the pattern contains `AM/PM` or `A/P`.
- **Other characters** such as `/`, `:`, `-`, `,`, `.` and spaces are kept as they are.
- **Names follow the language** of the browser or OBS.
- **Allowed characters:** a format may only contain letters, digits, spaces and `: . , / - " ' \`, up to 40 characters.

| Pattern | Gives |
|---|---|
| `{clock.time\|hh:mm}` | 15:04 |
| `{clock.time\|hh:mm:ss}` | 15:04:09 |
| `{clock.time\|h:mm am/pm}` | 3:04 pm |
| `{clock.date\|dd/mm/yyyy}` | 07/12/2026 |
| `{clock.date\|dd:mm:yyyy}` | 07:12:2026 |
| `{clock.date\|yyyy-mm-dd}` | 2026-12-07 |
| `{clock.date\|dddd d mmmm}` | Monday 7 December |
| `{clock.now\|ddd d mmm, h:mm AM/PM}` | Mon 7 Dec, 3:04 PM |
| `{clock.now\|"Today is" dddd}` | Today is Monday |

### Text

| Format | Gives |
|---|---|
| `upper` | UPPER CASE |
| `lower` | lower case |
| `value` | For a choice field, the stored value instead of its label |

## State conditions

A state's `when` is one condition: a yes/no tool value or a toggle field, optionally negated with `!`.

| Condition | True when |
|---|---|
| `timer.done` | The countdown `timer` has finished |
| `!timer.done` | It hasn't finished yet |
| `showClock` | The toggle field `showClock` is on |
| `!showClock` | It is off |

The first matching state wins. It replaces only the text it sets: `""` blanks that text, and `hide: true` hides the
whole panel in the view.

## Example

A design with a `minutes` duration field, a countdown `timer` from shown with a duration of `{minutes}`, and a clock
`clock`:

```text
Title:    Starting in {timer.remaining}
Subtitle: Doors opened at {clock.time|h:mm am/pm} · {clock.date|dddd d mmmm}
State:    when timer.done → title "Show starting soon", subtitle ""
```
