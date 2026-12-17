import { isObj } from '../validate/isObj';
import { MAX_TICKER_ENTRIES } from './MAX_TICKER_ENTRIES';
import type { TickerEntry } from './TickerEntry';

/**
 * The entries of a ticker. `tickerEntries` wins; without it the old `tickerItems` list is read (every item enabled, with ids
 * e1, e2...). Fields an entry has beyond id, text and enabled are kept. Duplicate or missing ids are replaced.
 */
export function normalizeTickerEntries(entries: unknown, legacyItems: unknown): TickerEntry[] {
    const seen = new Set<string>();
    const fresh = (): string => {
        let n = seen.size + 1;
        while (seen.has('e' + n)) n++;
        return 'e' + n;
    };
    if (Array.isArray(entries)) {
        return entries.filter(isObj).slice(0, MAX_TICKER_ENTRIES).map((e) => {
            const id = typeof e.id === 'string' && e.id && e.id.length <= 40 && !seen.has(e.id) ? e.id : fresh();
            seen.add(id);
            return { ...e, id, text: typeof e.text === 'string' ? e.text.slice(0, 500) : '', enabled: e.enabled === true } as TickerEntry;
        });
    }
    const items = Array.isArray(legacyItems) ? legacyItems.filter((x): x is string => typeof x === 'string').slice(0, MAX_TICKER_ENTRIES) : [];
    return items.map((t) => {
        const id = fresh();
        seen.add(id);
        return { id, text: t.slice(0, 500), enabled: true };
    });
}
