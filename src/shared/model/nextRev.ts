/** Revisions are timestamps, bumped monotonically, so the most recent edit wins on either side. */
export function nextRev(prev?: number): number {
    return Math.max((prev || 0) + 1, Date.now());
}
