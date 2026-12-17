/** An element of sanitised SVG as plain data: rendered by SvgNodes, never inserted as markup. */
export interface SvgNode {
    tag: string;
    attrs: Record<string, string>;
    children: (SvgNode | string)[];
}
