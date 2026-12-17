const UNITS = /^(?:(\d+(?:\.\d+)?)\s*h(?:ours?|rs?)?)?\s*(?:(\d+(?:\.\d+)?)\s*m(?:ins?|inutes?)?)?\s*(?:(\d+(?:\.\d+)?)\s*s(?:ecs?|econds?)?)?$/;

/**
 * Seconds from "90", "90s", "10m", "1h30m", "1h 30m 5s", "5:00" (mm:ss) or "1:05:00" (h:mm:ss).
 * A number is taken as seconds. Returns null when the text is not a duration.
 */
export function parseDuration(input: unknown): number | null {
    if (typeof input === 'number') return Number.isFinite(input) && input >= 0 ? input : null;
    if (typeof input !== 'string') return null;
    const s = input.trim().toLowerCase();
    if (!s || s.length > 40) return null;
    if (/^\d+(\.\d+)?$/.test(s)) return Number(s);
    let m = /^(\d{1,5}):(\d{1,2})(?::(\d{1,2}))?$/.exec(s);
    if (m) {
        if (m[3] === undefined) return Number(m[2]) < 60 ? Number(m[1]) * 60 + Number(m[2]) : null;
        return Number(m[2]) < 60 && Number(m[3]) < 60 ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : null;
    }
    m = UNITS.exec(s);
    if (m && (m[1] || m[2] || m[3])) return Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60 + Number(m[3] || 0);
    return null;
}
