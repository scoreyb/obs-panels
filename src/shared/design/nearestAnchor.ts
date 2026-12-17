import type { Anchor } from './Anchor';
import { ANCHORS } from './ANCHORS';
import { FRAME } from './FRAME';

/** The anchor whose third of the 1920x1080 frame holds the point (a panel's centre). */
export function nearestAnchor(x: number, y: number): Anchor {
    const third = (v: number, size: number) => (v < size / 3 ? 0 : v < (size * 2) / 3 ? 1 : 2);
    return ANCHORS[third(y, FRAME.height) * 3 + third(x, FRAME.width)];
}
