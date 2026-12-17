import type { Condition } from './Condition';

const CONDITION = /^(!?)\s*([a-z][a-z0-9_]{0,31}(?:\.[a-z][a-z0-9_]{0,31})?)$/;

/** Read a `when`: `toolId.value`, `param`, or either with a `!` in front. Nothing else is a condition (null). */
export function parseCondition(when: unknown): Condition | null {
    if (typeof when !== 'string') return null;
    const m = CONDITION.exec(when.trim());
    return m ? { name: m[2], not: m[1] === '!' } : null;
}
