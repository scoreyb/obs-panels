import type { Anchor } from '../shared/design/Anchor';

/** An anchor as [row, column]: 'bottom-left' -> ['bottom', 'left'], 'center' -> ['middle', 'center']. */
export function anchorParts(anchor: Anchor): [string, string] {
    if (anchor === 'center') return ['middle', 'center'];
    const [v, h] = anchor.split('-');
    return [v, h];
}
