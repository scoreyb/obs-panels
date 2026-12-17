/** Which design a panel uses: a built-in preset, or a saved design of the library (by entry id). The panel still carries its own copy of the design. */
export interface DesignRef {
    kind: 'preset' | 'custom';
    id: string;
}
