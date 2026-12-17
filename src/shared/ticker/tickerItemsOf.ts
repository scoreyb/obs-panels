import type { TickerEntry } from './TickerEntry';

/** The texts that scroll: the enabled entries that say something. */
export function tickerItemsOf(entries: TickerEntry[]): TickerEntry[] {
    return entries.filter((e) => e.enabled && e.text.trim() !== '');
}
