/** A card being dragged: it follows the pointer (fixed position) while a placeholder holds its drop position in the list. */
export interface RundownDrag {
    id: string;
    /** among the other cards: how many are above the drop position */
    to: number;
    /** the card's size and where it is on screen now (it follows the pointer) */
    left: number;
    top: number;
    width: number;
    height: number;
}
