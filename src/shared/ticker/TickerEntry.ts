/** One headline of a ticker: `text` may hold {placeholders}; only enabled entries scroll. */
export interface TickerEntry {
    id: string;
    text: string;
    enabled: boolean;
}
