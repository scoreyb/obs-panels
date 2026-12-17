import type { Design } from './Design';
import type { Overflow } from './Overflow';

/**
 * What "If text doesn't fit" does for a design. `auto` grows the box when its background can grow without
 * distortion (plain fills, the ribbon, sliced or covering artwork) and shrinks the text otherwise.
 */
export function resolveOverflow(design: Design): Exclude<Overflow, 'auto'> {
    const mode = design.layout.overflow;
    if (mode !== 'auto') return mode;
    const { type, fit } = design.background;
    if (['svg', 'animated-svg'].includes(type) && design.shape.clip === 'ribbon') return 'grow'; // the ribbon's end is a fixed cap
    if (design.shape.clip === 'blob') return 'shrink';
    if (['solid', 'gradient', 'glass'].includes(type)) return 'grow';
    return fit === 'slice' || fit === 'cover' ? 'grow' : 'shrink';
}
