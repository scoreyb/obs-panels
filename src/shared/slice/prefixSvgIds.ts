/**
 * Give every id in an SVG markup string a prefix, and rewrite what points at those ids: url(#id),
 * href="#id" and SMIL begin/end timing references ("id.end"). Lets several copies of one SVG share a page.
 */
export function prefixSvgIds(markup: string, prefix: string): string {
    const ids = new Set<string>();
    for (const m of markup.matchAll(/\sid\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) ids.add((m[1] ?? m[2]) as string);
    if (!ids.size) return markup;
    let out = markup.replace(/(\sid\s*=\s*)(["'])([^"']*)\2/g, (_m, a, q, v) => `${a}${q}${prefix}${v}${q}`);
    out = out.replace(/url\(\s*(['"]?)#([^)'"\s]+)\1\s*\)/g, (m, q, id) => (ids.has(id) ? `url(${q}#${prefix}${id}${q})` : m));
    out = out.replace(/((?:xlink:)?href\s*=\s*)(["'])#([^"']*)\2/g, (m, a, q, id) => (ids.has(id) ? `${a}${q}#${prefix}${id}${q}` : m));
    out = out.replace(/(\s(?:begin|end)\s*=\s*)(["'])([^"']*)\2/g, (_m, a, q, v) => `${a}${q}${v.replace(/(^|;\s*)([A-Za-z_][\w-]*)\./g, (mm: string, pre: string, id: string) => (ids.has(id) ? `${pre}${prefix}${id}.` : mm))}${q}`);
    return out;
}
