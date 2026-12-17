import type { StateFieldChoice } from './StateFieldChoice';

export const STATE_FIELDS: StateFieldChoice[] = [
    { key: 'title', label: 'Title', list: false, multiline: false },
    { key: 'subtitle', label: 'Subtitle', list: false, multiline: false },
    { key: 'body', label: 'Lines', list: false, multiline: true },
    { key: 'items', label: 'Bullets', list: true, multiline: true },
    { key: 'label', label: 'Label', list: false, multiline: false },
    { key: 'tickerItems', label: 'Ticker items', list: true, multiline: true },
];
