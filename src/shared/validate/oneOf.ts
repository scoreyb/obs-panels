/** `v` when it is one of `list`, else `def`. */
export function oneOf<T extends string>(v: unknown, list: readonly T[], def: T): T {
    return (list as readonly unknown[]).includes(v) ? (v as T) : def;
}
