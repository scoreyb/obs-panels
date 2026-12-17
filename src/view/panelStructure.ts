import { tickerEntriesOf } from '../shared/ticker/tickerEntriesOf';
import { tickerItemsOf } from '../shared/ticker/tickerItemsOf';
import type { Panel } from '../shared/model/Panel';

/**
 * What decides how a panel's boxes are built: its design, which text layers exist, and a ticker's own items (it works out its
 * length and speed from them). Anything else about the content, like what the title says, is patched into the boxes in place,
 * so a running entrance, loop or ticker is not restarted by an edit.
 */
export function panelStructure(panel: Panel): string {
    const c = panel.content;
    const ticker = panel.design.layout.kind === 'ticker';
    return JSON.stringify([
        // the speed of a ticker is adopted when its loop wraps (see PanelTicker), so it does not rebuild the boxes
        ticker ? { ...panel.design, animation: { ...panel.design.animation, tickerSpeed: 0 } } : panel.design,
        !!c.title, !!c.subtitle, !!c.body, c.items.length, !!c.label, !!c.logo, !!c.image,
        // a ticker's boxes exist while it has something to scroll; which entries scroll is decided by the track itself
        ticker ? tickerItemsOf(tickerEntriesOf(c)).length > 0 : null,
    ]);
}
