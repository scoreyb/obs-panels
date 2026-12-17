import type { DesignAttach } from '../design/DesignAttach';
import type { PanelBoxInFrame } from '../design/PanelBoxInFrame';

/**
 * The top-left of a panel of size `own` attached to `target` as `attach` says. `natural` is where its own anchor and offset put
 * it; it is kept on the axis along the target's edge when the alignment is 'none'.
 */
export function placeAttached(attach: DesignAttach, target: PanelBoxInFrame, own: { w: number; h: number }, natural: { x: number; y: number }): { x: number; y: number } {
    const { side, align, gap } = attach;
    const along = (start: number, size: number, ownSize: number, nat: number) =>
        align === 'start' ? start : align === 'center' ? start + (size - ownSize) / 2 : align === 'end' ? start + size - ownSize : nat;
    if (side === 'above' || side === 'below') {
        return { x: along(target.x, target.w, own.w, natural.x), y: side === 'above' ? target.y - own.h - gap : target.y + target.h + gap };
    }
    return { x: side === 'left' ? target.x - own.w - gap : target.x + target.w + gap, y: along(target.y, target.h, own.h, natural.y) };
}
