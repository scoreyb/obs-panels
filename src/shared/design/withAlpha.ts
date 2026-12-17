/** '#rrggbb' + opacity (0-100) -> CSS colour. Non-hex colours use color-mix. */
export function withAlpha(c: string, opacity: number): string {
    if (opacity >= 100) return c;
    const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c);
    if (m) {
        let h = m[1];
        if (h.length === 3) h = [...h].map((x) => x + x).join('');
        const n = parseInt(h, 16);
        return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${opacity / 100})`;
    }
    return `color-mix(in srgb, ${c} ${opacity}%, transparent)`;
}
