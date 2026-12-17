/** A colour as the #rrggbb an <input type="color"> needs (white when it is not a hex colour). */
export function hexOf(value: string): string {
    if (/^#[0-9a-f]{6}$/i.test(value)) return value.toLowerCase();
    if (/^#[0-9a-f]{3}$/i.test(value)) return '#' + [...value.slice(1)].map((c) => c + c).join('').toLowerCase();
    return '#ffffff';
}
