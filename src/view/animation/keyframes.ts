import type { Anchor } from '../../shared/design/Anchor';
import type { AnimIn } from '../../shared/design/AnimIn';
import type { LayoutKind } from '../../shared/design/LayoutKind';
import { prefersReducedMotion } from '../prefersReducedMotion';
import { direction } from './direction';

/** Keyframes for an entrance (or, reversed, an exit). Returns null for 'none'. */
export function keyframes(type: AnimIn, anchor: Anchor, entering: boolean, kind: LayoutKind = 'box'): Keyframe[] | null {
    let [dx, dy] = direction(anchor);
    if (prefersReducedMotion() && type !== 'none') type = 'fade';
    let frames: Keyframe[];
    switch (type) {
        case 'slide':
            frames = kind === 'ticker' ? [{ transform: `translateY(${dy * 100 || 100}%)` }, { transform: 'none' }] : [{ transform: `translate(${dx * 140}px, ${dy * 70}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }];
            break;
        case 'wipe': {
            if (anchor === 'center') [dx, dy] = [-1, 0];
            const from = dx < 0 ? 'inset(0 100% 0 0)' : dx > 0 ? 'inset(0 0 0 100%)' : dy < 0 ? 'inset(0 0 100% 0)' : 'inset(100% 0 0 0)';
            frames = [{ clipPath: from }, { clipPath: 'inset(0 0 0 0)' }];
            break;
        }
        case 'fade':
            frames = [{ opacity: 0 }, { opacity: 1 }];
            break;
        case 'pop':
            frames = [{ transform: 'scale(0.6)', opacity: 0, offset: 0 }, { transform: 'scale(1.06)', opacity: 1, offset: 0.7 }, { transform: 'scale(1)', opacity: 1, offset: 1 }];
            break;
        case 'zoom':
            frames = [{ transform: 'scale(0.8)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }];
            break;
        case 'rise':
            frames = [{ transform: 'translateY(60px)', opacity: 0 }, { transform: 'none', opacity: 1 }];
            break;
        default:
            return null;
    }
    if (entering) return frames;
    return frames.reverse().map((f) => (f.offset === undefined || f.offset === null ? f : { ...f, offset: 1 - f.offset }));
}
