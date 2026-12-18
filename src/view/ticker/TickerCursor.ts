import type { TickerEntry } from '../../shared/ticker/TickerEntry';
import { tickerItemsOf } from '../../shared/ticker/tickerItemsOf';

/**
 * Walks the enabled entries in order and wraps to the first. It reads the entries only when asked for the next one, so edits,
 * entries switched on or off, new entries and reordering take effect from then on and never reach a segment that is already there.
 */
export class TickerCursor {
    private lastId: string | null = null;
    private position = 0;

    /** the entry to append next (null: nothing is enabled) */
    next(entries: readonly TickerEntry[]): TickerEntry | null {
        const list = tickerItemsOf(entries as TickerEntry[]);
        if (!list.length) return null;
        let i = 0;
        if (this.lastId !== null) {
            const at = list.findIndex((e) => e.id === this.lastId);
            // the last one is gone (removed or switched off): the one that took its place comes next
            i = at >= 0 ? (at + 1) % list.length : this.position % list.length;
        }
        this.lastId = list[i].id;
        this.position = i;
        return list[i];
    }
}
