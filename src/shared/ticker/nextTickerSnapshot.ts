import type { TickerEntry } from './TickerEntry';
import { tickerItemsOf } from './tickerItemsOf';

const same = (a: TickerEntry[], b: TickerEntry[]) => a.length === b.length && a.every((e, i) => e.id === b[i].id && e.text === b[i].text);

/**
 * What the ticker plays next. `playing` is the snapshot on the track, `latest` the entries as they are now. Changes are adopted
 * only at the wrap of the loop (`atWrap`) or while the ticker is not on screen (`onAir` false); otherwise the snapshot stays.
 * Returns `playing` itself when nothing changes.
 */
export function nextTickerSnapshot(playing: TickerEntry[], latest: TickerEntry[], atWrap: boolean, onAir: boolean): TickerEntry[] {
    if (onAir && !atWrap) return playing;
    const next = tickerItemsOf(latest).map(({ id, text }) => ({ id, text, enabled: true }));
    return same(playing, next) ? playing : next;
}
