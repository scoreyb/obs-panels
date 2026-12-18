import type { TickerEntry } from './TickerEntry';

import type { TickerStatus } from './TickerStatus';

/**
 * What a row of the dock says about an entry. `playing` is what the view reports to be on screen on the track (null: not reported,
 * the ticker is not on air). On air: a segment with this very text is on screen. Queued: enabled but not on screen yet, either
 * waiting for the cursor or edited since (the old text may still be passing by). Off: switched off.
 */
export function tickerEntryStatus(entry: TickerEntry, playing: { id: string; text: string }[] | null): TickerStatus {
    if (!entry.enabled) return 'off';
    return playing?.some((p) => p.id === entry.id && p.text === entry.text) ? 'on-air' : 'queued';
}
