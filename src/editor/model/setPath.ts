/** Put a value at a dotted path ("shape.border.width") inside an object. */
export function setPath(root: object, path: string, value: unknown): void {
    const keys = path.split('.');
    const last = keys.pop()!;
    (keys.reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], root) as Record<string, unknown>)[last] = value;
}
