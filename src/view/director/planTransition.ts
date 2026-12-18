import type { Plan } from './Plan';
import type { PlanStep } from './PlanStep';
import type { Presented } from './Presented';

/**
 * From what is on screen to what is wanted (id -> on air), for every panel at once: first the panels that are no longer wanted
 * exit, then the layout moves (what hung from them closes up, or makes room for the ones coming), then the panels that are wanted
 * enter. A phase with nothing to do is left out. A panel that is leaving and wanted back is `restore`d at once; a panel that is
 * entering and wanted keeps entering. `settling`: a layout glide is still running, so entrances wait for it even if nothing moves now.
 */
export function planTransition(presented: ReadonlyMap<string, Presented>, wanted: ReadonlyMap<string, boolean>, settling = false): Plan {
    const exit: string[] = [];
    const enter: string[] = [];
    const restore: string[] = [];
    const collapsed: Record<string, boolean> = {};
    let moves = false;
    for (const [id, on] of wanted) {
        const now = presented.get(id) ?? { phase: 'off', collapsed: true, grouped: false };
        if (on) {
            if (now.phase === 'off') enter.push(id);
            else if (now.phase === 'exiting') restore.push(id);
        } else if (now.phase !== 'off') exit.push(id);
        if (now.grouped) {
            collapsed[id] = !on;
            if (now.collapsed !== !on) moves = true;
        }
    }
    const steps: PlanStep[] = [];
    if (exit.length) steps.push({ kind: 'exit', ids: exit });
    if (moves || (settling && enter.length)) steps.push({ kind: 'layout', collapsed });
    if (enter.length) steps.push({ kind: 'enter', ids: enter });
    return { restore, steps };
}
