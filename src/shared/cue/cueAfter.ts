/** The `cue` value to store once the panel at `index` has been taken live. */
export function cueAfter(index: number, count: number): number {
    return count ? (index + 1) % count : 0;
}
