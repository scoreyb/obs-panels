import type { Align } from './Align';
import type { Anchor } from './Anchor';
import type { LayoutKind } from './LayoutKind';
import type { Overflow } from './Overflow';
import type { VAlign } from './VAlign';

export interface DesignLayout {
    kind: LayoutKind;
    anchor: Anchor;
    offsetX: number;
    offsetY: number;
    /** 'auto' or a percentage of the frame width */
    width: 'auto' | number;
    height: number;
    safeMargin: number;
    align: Align;
    valign: VAlign;
    paddingX: number;
    paddingY: number;
    overflow: Overflow;
    minScale: number;
    scrollSpeed: number;
    maxHeight: number;
}
