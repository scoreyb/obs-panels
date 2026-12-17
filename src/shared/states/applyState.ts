import type { PanelContent } from '../model/PanelContent';
import type { DesignState } from './DesignState';
import { STATE_LIST_FIELDS } from './STATE_LIST_FIELDS';
import { STATE_TEXT_FIELDS } from './STATE_TEXT_FIELDS';

/** The content with a state's fields laid over it (a new object; the content itself is left alone). */
export function applyState(content: PanelContent, state: DesignState | null | undefined): PanelContent {
    if (!state) return content;
    const out = { ...content };
    for (const k of STATE_TEXT_FIELDS) if (typeof state[k] === 'string') out[k] = state[k];
    for (const k of STATE_LIST_FIELDS) if (Array.isArray(state[k])) out[k] = [...state[k]];
    // a state's own ticker list replaces the entries (all on)
    if (Array.isArray(state.tickerItems)) out.tickerEntries = state.tickerItems.map((text, i) => ({ id: 's' + (i + 1), text, enabled: true }));
    return out;
}
