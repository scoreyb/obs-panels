import { templateTokens } from './templateTokens';

/** Names a template uses that are not in `known` (a Set, array or lookup function), without repeats. */
export function unknownTokens(str: unknown, known: Set<string> | string[] | ((name: string) => unknown)): string[] {
    const has = known instanceof Set ? (n: string) => known.has(n) : Array.isArray(known) ? (n: string) => known.includes(n) : (n: string) => known(n) !== undefined;
    return [...new Set(templateTokens(str).map((t) => t.name))].filter((n) => !has(n));
}
