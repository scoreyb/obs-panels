import type { SvgNode } from './SvgNode';

export interface SanitizedSvg {
    /** the <svg> root */
    root: SvgNode;
    /** the same artwork as markup (for slicing it into several copies) */
    markup: string;
}
