/** Whether a tool value or setting counts as "on" in a condition: not false, 0, empty or missing. */
export function isTruthy(v: unknown): boolean {
    if (Array.isArray(v)) return v.length > 0;
    if (typeof v === 'number') return Number.isFinite(v) && v !== 0;
    return !!v;
}
