import { tickerEntriesOf } from '../../shared/ticker/tickerEntriesOf';
import type { TickerStatus } from '../../shared/ticker/TickerStatus';
import { tickerEntryStatus } from '../../shared/ticker/tickerEntryStatus';
import type { Panel } from '../../shared/model/Panel';

/** The status of each ticker entry of a panel, by entry id. `playing` is what the view reports; it only counts while the panel is live. */
export function tickerStatuses(panel: Panel, playing: { id: string; text: string }[] | undefined): Map<string, TickerStatus> {
    const on = panel.display ? playing ?? null : null;
    return new Map(tickerEntriesOf(panel.content).map((e) => [e.id, tickerEntryStatus(e, on)]));
}
