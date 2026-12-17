// Cue list helpers. `state.cue` is the rundown position the search for the next cue starts from:
// the index right after the panel that was most recently cued or taken live.

/** Index of the next panel that is not live, searching from `cue` and wrapping round; -1 if all are live. */
export function nextCueIndex(panels: { display: boolean }[], cue: unknown): number {
    const n = panels.length;
    if (!n) return -1;
    const start = ((Number.isInteger(cue) ? (cue as number) : 0) % n + n) % n;
    for (let k = 0; k < n; k++) {
        const i = (start + k) % n;
        if (!panels[i].display) return i;
    }
    return -1;
}
