import type { PanelContent } from '../model/PanelContent';
import { normalizeTickerEntries } from './normalizeTickerEntries';
import type { TickerEntry } from './TickerEntry';

/** The entries of a content (read from the old `tickerItems` when it has no entries field). */
export function tickerEntriesOf(content: Pick<PanelContent, 'tickerEntries' | 'tickerItems'>): TickerEntry[] {
    return Array.isArray(content.tickerEntries) ? content.tickerEntries : normalizeTickerEntries(undefined, content.tickerItems);
}
