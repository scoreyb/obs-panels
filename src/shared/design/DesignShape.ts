import type { Clip } from './Clip';
import type { DesignBorder } from './DesignBorder';

export interface DesignShape {
    radius: number;
    /** per-corner radii (top-left, top-right, bottom-right, bottom-left) or null for `radius` */
    corners: number[] | null;
    border: DesignBorder;
    shadow: boolean;
    clip: Clip;
}
