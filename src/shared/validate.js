// Tiny validators shared by the design and parameter normalisers. Pure, no DOM.

export const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

export function num(v, def, min, max) {
    const n = typeof v === 'number' && Number.isFinite(v) ? v : def;
    return Math.min(max, Math.max(min, n));
}

const COLOUR = /^(#[0-9a-f]{3,8}|transparent|[a-z]{3,24}|(?:rgb|hsl)a?\([0-9a-z.,%\s\/+-]{1,60}\))$/i;
export function colourOr(v, def) {
    return typeof v === 'string' && COLOUR.test(v.trim()) ? v.trim() : def;
}
