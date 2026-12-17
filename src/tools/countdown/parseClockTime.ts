/** "HH:MM" (24 hour) to { h, m }, or null. */
export function parseClockTime(text: unknown): { h: number; m: number } | null {
    const m = /^\s*(\d{1,2}):(\d{2})\s*$/.exec(typeof text === 'string' ? text : '');
    return m && Number(m[1]) < 24 && Number(m[2]) < 60 ? { h: Number(m[1]), m: Number(m[2]) } : null;
}
