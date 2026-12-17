/** Which group a panel came from: a built-in preset group, or a saved group of the library (by entry id). */
export interface GroupRef {
    kind: 'preset' | 'custom';
    id: string;
}
