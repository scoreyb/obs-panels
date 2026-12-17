/** `v` when it is a finite number, else `def`; clamped to [min, max]. */
export function num(v: unknown, def: number, min: number, max: number): number {
    const n = typeof v === 'number' && Number.isFinite(v) ? v : def;
    return Math.min(max, Math.max(min, n));
}
