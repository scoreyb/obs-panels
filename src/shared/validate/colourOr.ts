const COLOUR = /^(#[0-9a-f]{3,8}|transparent|[a-z]{3,24}|(?:rgb|hsl)a?\([0-9a-z.,%\s\/+-]{1,60}\))$/i;

/** `v` (trimmed) when it looks like a safe CSS colour, else `def`. */
export function colourOr(v: unknown, def: string): string {
    return typeof v === 'string' && COLOUR.test(v.trim()) ? v.trim() : def;
}
