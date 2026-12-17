import { isObj } from '../validate/isObj';

/**
 * Copy the fields of `raw` that `clean` (a normalised copy of the same object) does not have onto `clean`.
 * This is how state written by a newer build survives a read and write by an older one: whatever this build
 * does not understand is kept as it was. Mutates and returns `clean`.
 */
export function carryUnknown<T extends object>(raw: unknown, clean: T): T {
    if (!isObj(raw)) return clean;
    const target = clean as Record<string, unknown>;
    for (const [k, v] of Object.entries(raw)) if (!(k in target)) target[k] = structuredClone(v);
    return clean;
}
