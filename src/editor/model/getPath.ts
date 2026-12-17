/** The value at a dotted path ("shape.border.width") inside an object. */
export function getPath(root: unknown, path: string): unknown {
    return path.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], root);
}
