import type { PanelContent } from './PanelContent';

export function defaultContent(): PanelContent {
    return { title: '', subtitle: '', body: '', items: [], tickerEntries: [], tickerItems: [], label: '', logo: '', image: '', imageWidth: 400, params: {}, toolSettings: {} };
}
