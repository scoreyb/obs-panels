/** A colour as #rrggbb, or null when it is not a hex colour (#rgb is widened). */
export function normalizeHex(value: string | null | undefined): string | null {
    const m = /^#([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(value || '');
    if (!m) return null;
    return '#' + (m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1]).toLowerCase();
}
