import type { PanelContent } from '../model/PanelContent';
import type { TickerEntry } from './TickerEntry';

/** Set a content's ticker entries and the old `tickerItems` list that mirrors the enabled ones. Mutates and returns the content. */
export function withTickerEntries(content: PanelContent, entries: TickerEntry[]): PanelContent {
    content.tickerEntries = entries;
    content.tickerItems = entries.filter((e) => e.enabled).map((e) => e.text);
    return content;
}
