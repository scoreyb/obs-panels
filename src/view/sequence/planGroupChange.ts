import type { MemberAir } from './MemberAir';
import type { SequenceStep } from './SequenceStep';

/**
 * From what a group instance is doing now to what the state wants (id -> on air): first the members going off air exit, then the
 * layout moves (what hung from them closes up, or makes room for the ones coming), then the members coming on air enter.
 * A step with nothing to do is left out.
 */
export function planGroupChange(current: Record<string, MemberAir>, want: Record<string, boolean>): SequenceStep[] {
    const ids = Object.keys(want);
    const exit = ids.filter((id) => current[id]?.air && !want[id]);
    const enter = ids.filter((id) => want[id] && !current[id]?.air);
    const moves = ids.some((id) => (current[id]?.collapsed ?? true) !== !want[id]);
    const steps: SequenceStep[] = [];
    if (exit.length) steps.push({ kind: 'exit', ids: exit });
    if (moves) steps.push({ kind: 'layout', collapsed: Object.fromEntries(ids.map((id) => [id, !want[id]])) });
    if (enter.length) steps.push({ kind: 'enter', ids: enter });
    return steps;
}
