import type { AttachAlign } from '../../shared/design/AttachAlign';
import type { DesignAttach } from '../../shared/design/DesignAttach';
import type { PanelBoxInFrame } from '../../shared/design/PanelBoxInFrame';
import type { GhostBox } from './GhostBox';

const TOL = 0.51;
const near = (a: number, b: number) => Math.abs(a - b) <= TOL;
const R = (v: number) => Math.round(v * 100) / 100;

/**
 * The attachment a dropped panel implies: one of its edges sits against the opposite edge of a ghost (my bottom on its top is
 * 'above'...), `gap` px off it when that is the gap the panel is held at (`hold`) and flush otherwise. Along the edge the alignment
 * is 'start' when the near edges line up, 'center' when the centres do, 'end' when the far edges do, else 'none'. Null when no
 * edge touches a ghost's. When several do, the one lined up best wins.
 */
export function inferAttach(box: PanelBoxInFrame, ghosts: GhostBox[], hold?: Pick<DesignAttach, 'to' | 'side' | 'gap'> | null): DesignAttach | null {
    let best: { attach: DesignAttach; score: number } | null = null;
    const alignOf = (a0: number, aSize: number, b0: number, bSize: number): AttachAlign =>
        near(a0, b0) ? 'start' : near(a0 + aSize / 2, b0 + bSize / 2) ? 'center' : near(a0 + aSize, b0 + bSize) ? 'end' : 'none';
    for (const g of ghosts) {
        const gaps = (side: DesignAttach['side']) => (hold && hold.to === g.key && hold.side === side && hold.gap !== 0 ? [hold.gap, 0] : [0]);
        const tries: { side: DesignAttach['side']; gap: number; at: boolean; align: AttachAlign }[] = [];
        for (const gap of gaps('above')) tries.push({ side: 'above', gap, at: near(box.y + box.h, g.y - gap), align: alignOf(box.x, box.w, g.x, g.w) });
        for (const gap of gaps('below')) tries.push({ side: 'below', gap, at: near(box.y, g.y + g.h + gap), align: alignOf(box.x, box.w, g.x, g.w) });
        for (const gap of gaps('left')) tries.push({ side: 'left', gap, at: near(box.x + box.w, g.x - gap), align: alignOf(box.y, box.h, g.y, g.h) });
        for (const gap of gaps('right')) tries.push({ side: 'right', gap, at: near(box.x, g.x + g.w + gap), align: alignOf(box.y, box.h, g.y, g.h) });
        for (const t of tries) {
            if (!t.at) continue;
            const score = t.align === 'none' ? 0 : 1;
            if (!best || score > best.score) best = { attach: { to: g.key, side: t.side, align: t.align, gap: R(t.gap) }, score };
        }
    }
    return best ? best.attach : null;
}
