import type { Anchor } from '../../shared/design/Anchor';
import { prefersReducedMotion } from '../prefersReducedMotion';
import { direction } from './direction';

/** Keyframes for each text layer sliding in after the panel (the stagger). */
export function layerFrames(anchor: Anchor): Keyframe[] {
    const [dx, dy] = direction(anchor);
    if (prefersReducedMotion()) return [{ opacity: 0 }, { opacity: 1 }];
    return [{ opacity: 0, transform: `translate(${dx * 40}px, ${dx === 0 ? dy * 24 : 0}px)` }, { opacity: 1, transform: 'none' }];
}
