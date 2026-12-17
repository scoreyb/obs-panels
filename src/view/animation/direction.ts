import type { Anchor } from '../../shared/design/Anchor';
import { anchorParts } from '../anchorParts';

/** The side a panel enters from, as a unit vector. */
export function direction(anchor: Anchor): [number, number] {
    const [row, col] = anchorParts(anchor);
    if (col === 'left') return [-1, 0];
    if (col === 'right') return [1, 0];
    if (row === 'top') return [0, -1];
    return [0, 1];
}
