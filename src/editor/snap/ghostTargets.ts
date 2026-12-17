import type { DesignAttach } from '../../shared/design/DesignAttach';
import type { GhostBox } from './GhostBox';
import type { SnapTarget } from './SnapTarget';

/**
 * The snap lines the ghosts add: each one's start, centre and end along both axes. For the ghost the panel is already attached
 * to, the line that is `gap` px off its facing edge is added too, so a panel held at a gap snaps back to that gap.
 */
export function ghostTargets(ghosts: GhostBox[], hold?: Pick<DesignAttach, 'to' | 'side' | 'gap'> | null): { x: SnapTarget[]; y: SnapTarget[] } {
    const x: SnapTarget[] = [];
    const y: SnapTarget[] = [];
    for (const g of ghosts) {
        for (const v of [g.x, g.x + g.w / 2, g.x + g.w]) x.push({ value: v, kind: 'ghost', ghost: g.key });
        for (const v of [g.y, g.y + g.h / 2, g.y + g.h]) y.push({ value: v, kind: 'ghost', ghost: g.key });
        if (hold && hold.to === g.key && hold.gap !== 0) {
            if (hold.side === 'above') y.push({ value: g.y - hold.gap, kind: 'ghost', ghost: g.key });
            else if (hold.side === 'below') y.push({ value: g.y + g.h + hold.gap, kind: 'ghost', ghost: g.key });
            else if (hold.side === 'left') x.push({ value: g.x - hold.gap, kind: 'ghost', ghost: g.key });
            else x.push({ value: g.x + g.w + hold.gap, kind: 'ghost', ghost: g.key });
        }
    }
    return { x, y };
}
