/** `v` when it is a boolean, else `def`. */
export const bool = (v: unknown, def: boolean): boolean => (typeof v === 'boolean' ? v : def);
