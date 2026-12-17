import { withTickerEntries } from '../../shared/ticker/withTickerEntries';
import type { PanelContent } from '../../shared/model/PanelContent';

/**
 * Copy only the content the editor changed (see changedContentKeys) from the draft to a panel, so that edits made in the
 * dock meanwhile survive. A field the draft no longer has is removed from the panel. Mutates `target`.
 */
export function copyContentKeys(target: PanelContent, source: PanelContent, keys: Iterable<string>): void {
    target.params = target.params || {};
    for (const k of keys) {
        if (k.startsWith('param:')) {
            const id = k.slice(6);
            if (id in source.params) target.params[id] = structuredClone(source.params[id]);
            else delete target.params[id];
        } else if (k === 'tickerEntries') withTickerEntries(target, structuredClone(source.tickerEntries));
        else (target as unknown as Record<string, unknown>)[k] = (source as unknown as Record<string, unknown>)[k];
    }
}
