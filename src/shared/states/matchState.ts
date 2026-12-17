import type { DesignState } from './DesignState';
import { isTruthy } from './isTruthy';
import { parseCondition } from './parseCondition';

/** The index of the first state whose condition holds, or -1. `raw` gives the value of a name (tool value or setting). */
export function matchState(states: DesignState[], raw: (name: string) => unknown): number {
    return states.findIndex((s) => {
        const c = parseCondition(s.when);
        return !!c && isTruthy(raw(c.name)) !== c.not;
    });
}
