export interface TimelineBar {
    kind: 'in' | 'hold' | 'out';
    /** percentages of the whole timeline */
    left: number;
    width: number;
}
