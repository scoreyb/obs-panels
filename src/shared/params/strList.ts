import { PARAM_LIMITS } from './PARAM_LIMITS';

/** A list of strings: only strings, at most 50 items of at most 500 characters. */
export const strList = (v: unknown): string[] =>
    Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, PARAM_LIMITS.listItems).map((x) => x.slice(0, PARAM_LIMITS.text)) : [];
