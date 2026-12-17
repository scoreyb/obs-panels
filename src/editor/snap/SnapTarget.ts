export interface SnapTarget {
    value: number;
    kind: 'edge' | 'centre' | 'safe' | 'ghost';
    /** for a ghost line: the ghost it belongs to */
    ghost?: string;
}
