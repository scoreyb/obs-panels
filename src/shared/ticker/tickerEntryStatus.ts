import type { TickerEntry } from './TickerEntry';

import type { TickerStatus } from './TickerStatus';

/**
 * What a row of the dock says about an entry. `playing` is what the view reports to be on the track (null: not reported, the
 * ticker is not on air). On air: playing with this very text. Queued: enabled but not on the track yet (or edited since).
 * Leaving: switched off but still scrolling until the loop wraps.
 */
export function tickerEntryStatus(entry: TickerEntry, playing: { id: string; text: string }[] | null): TickerStatus {
    const on = playing?.find((p) => p.id === entry.id);
    if (entry.enabled) return on && on.text === entry.text ? 'on-air' : 'queued';
    return on ? 'leaving' : 'off';
}
