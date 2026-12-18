import type { Design } from '../design/Design';
import type { PanelBoxInFrame } from '../design/PanelBoxInFrame';
import { detachLayout } from '../design/detachLayout';

/**
 * The members without `memberId`. The ones that were attached to it are detached and stay where they are: `boxes` has where each
 * member sits now (by member id); without a box the attachment is just dropped.
 */
export function removeMember<T extends { memberId: string; design: Design }>(members: T[], memberId: string, boxes: Map<string, PanelBoxInFrame> = new Map()): T[] {
    return members
        .filter((m) => m.memberId !== memberId)
        .map((m) => {
            if (m.design.layout.attach?.to !== memberId) return m;
            const design = structuredClone(m.design);
            design.layout = detachLayout(design.layout, boxes.get(m.memberId));
            return { ...m, design };
        });
}
