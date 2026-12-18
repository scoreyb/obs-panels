/** px per frame to scroll while dragging at `y`: up (negative) near `top`, down near `bottom`, faster the closer to the edge; 0 elsewhere. */
export function autoScrollSpeed(y: number, top: number, bottom: number, zone = 48, max = 16): number {
    if (y < top + zone) return -Math.min(max, Math.max(1, ((top + zone - y) / zone) * max));
    if (y > bottom - zone) return Math.min(max, Math.max(1, ((y - (bottom - zone)) / zone) * max));
    return 0;
}
