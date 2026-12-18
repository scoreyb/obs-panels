/** Where a dragged card goes among the others: how many of them (their vertical midpoints, top to bottom) lie above `y`. */
export function dropPosition(mids: number[], y: number): number {
    let n = 0;
    for (const m of mids) if (m < y) n++;
    return n;
}
