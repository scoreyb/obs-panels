import type { Condition } from './Condition';

/** The canonical text of a condition: `name` or `!name`. */
export const conditionText = (c: Condition): string => (c.not ? '!' : '') + c.name;
