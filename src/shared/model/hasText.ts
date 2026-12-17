import { normalizeContent } from './normalizeContent';

/** Does this content say anything at all? */
export function hasText(c: unknown): boolean {
    if (!c || typeof c !== 'object') return false;
    const n = normalizeContent(c);
    return !!(n.title || n.subtitle || n.body || n.items.length || n.tickerEntries.length || n.label || n.logo || n.image || Object.keys(n.params).length);
}
