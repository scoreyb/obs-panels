import type { PanelContent } from '../../shared/model/PanelContent';

/** What differs between two versions of the sample content: "title", "subtitle", "body", "tickerEntries" and "param:<id>". */
export function changedContentKeys(before: PanelContent, after: PanelContent): string[] {
    const keys: string[] = [];
    for (const k of ['title', 'subtitle', 'body'] as const) if (before[k] !== after[k]) keys.push(k);
    if (JSON.stringify(before.tickerEntries) !== JSON.stringify(after.tickerEntries)) keys.push('tickerEntries');
    for (const id of new Set([...Object.keys(before.params), ...Object.keys(after.params)])) {
        if (JSON.stringify(before.params[id]) !== JSON.stringify(after.params[id])) keys.push('param:' + id);
    }
    return keys;
}
