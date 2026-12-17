import type { DesignLayout } from './DesignLayout';

/**
 * How tall a growing box may get, in px (Infinity: no limit). `layout.maxHeight` when set, otherwise twice the
 * designed `height`, otherwise unlimited. Past it the text shrinks, then is cut off.
 */
export function effectiveMaxHeight(layout: Pick<DesignLayout, "height" | "maxHeight">): number {
    if (layout.maxHeight > 0) return layout.maxHeight;
    return layout.height > 0 ? layout.height * 2 : Infinity;
}
