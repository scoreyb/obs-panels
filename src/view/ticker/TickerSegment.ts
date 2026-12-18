/** One rendered entry on the conveyor. Its text is the entry's template as it was when the segment was appended and never changes. */
export interface TickerSegment {
    key: number;
    /** the entry it shows */
    id: string;
    /** the entry's template (may hold {placeholders}, which update in place) */
    text: string;
    /** left edge on the conveyor; on screen it is `start - travel` */
    start: number;
    /** measured width of the text plus the gap that follows it */
    width: number;
}
