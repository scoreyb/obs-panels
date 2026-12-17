/** The first moment at or after `from` (ms) when the local clock reads h:m. Rolls over midnight. */
export function nextOccurrence(from: number, h: number, m: number): number {
    const d = new Date(from);
    d.setHours(h, m, 0, 0);
    if (d.getTime() < from) d.setDate(d.getDate() + 1);
    return d.getTime();
}
