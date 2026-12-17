import { isObj } from '../validate/isObj';
import type { DesignState } from './DesignState';
import { STATE_LIST_FIELDS } from './STATE_LIST_FIELDS';
import { STATE_TEXT_FIELDS } from './STATE_TEXT_FIELDS';
import { conditionText } from './conditionText';
import { parseCondition } from './parseCondition';

const KNOWN = new Set<string>(['when', 'hide', ...STATE_TEXT_FIELDS, ...STATE_LIST_FIELDS]);

/**
 * One state: a valid `when` (written canonically) and only the fields it really sets. Fields this build does not know are kept
 * as they were, so a design from a newer build survives. Null when `when` is not a condition.
 */
export function normalizeDesignState(raw: unknown): DesignState | null {
    if (!isObj(raw)) return null;
    const cond = parseCondition(raw.when);
    if (!cond) return null;
    const out: DesignState = { when: conditionText(cond) };
    for (const k of STATE_TEXT_FIELDS) if (typeof raw[k] === 'string') out[k] = raw[k].slice(0, k === 'body' ? 5000 : 500);
    for (const k of STATE_LIST_FIELDS) if (Array.isArray(raw[k])) out[k] = raw[k].filter((x): x is string => typeof x === 'string').slice(0, 100).map((x) => x.slice(0, 500));
    if (raw.hide === true) out.hide = true;
    for (const [k, v] of Object.entries(raw)) if (!KNOWN.has(k)) out[k] = structuredClone(v);
    return out;
}
