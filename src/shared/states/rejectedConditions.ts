import { isObj } from '../validate/isObj';
import { parseCondition } from './parseCondition';

/** The `when` of every state in a raw design that normalising drops because it is not a condition (for telling the user why). */
export function rejectedConditions(raw: unknown): string[] {
    const list = isObj(raw) && Array.isArray(raw.states) ? raw.states : [];
    return list.filter((s) => isObj(s) && !parseCondition(s.when)).map((s) => String(s.when ?? '').slice(0, 60));
}
