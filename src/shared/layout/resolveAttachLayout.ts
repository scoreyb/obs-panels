import type { AttachItem } from './AttachItem';
import type { AttachPlacement } from './AttachPlacement';
import type { PanelBoxInFrame } from '../design/PanelBoxInFrame';
import { collapsedBox } from './collapsedBox';
import { placeAttached } from './placeAttached';

/**
 * Put every panel where it belongs: panels without an attachment (or whose target is missing, itself or part of a cycle) at their
 * own anchor and offset, attached panels against the resolved box of their target (so chains work: A above B above C).
 */
export function resolveAttachLayout(items: AttachItem[]): Map<string, AttachPlacement> {
    const out = new Map<string, AttachPlacement>();
    const targetOf = (item: AttachItem) =>
        item.attach && item.group !== null ? items.find((o) => o !== item && o.group === item.group && o.key === item.attach!.to) : undefined;
    const resolve = (item: AttachItem, path: Set<AttachItem>): AttachPlacement => {
        const done = out.get(item.id);
        if (done) return done;
        const natural = { x: item.zero.x + item.offset.x, y: item.zero.y + item.offset.y };
        let box: PanelBoxInFrame | null = null;
        // a hidden target counts as nothing: hang from its own target instead (and so on up the chain)
        const seen = new Set<AttachItem>([item]);
        for (let t = targetOf(item); t && !seen.has(t) && !path.has(t); ) {
            if (!t.collapsed) {
                box = resolve(t, new Set([...path, item]));
                break;
            }
            seen.add(t);
            const next = targetOf(t);
            if (!next || seen.has(next)) {
                box = collapsedBox(t);
                break;
            }
            t = next;
        }
        let pos = natural;
        let attached = false;
        if (box) {
            pos = placeAttached(item.attach!, box, item.size, natural);
            attached = true;
        }
        const r = (v: number) => Math.round(v * 100) / 100;
        const placement: AttachPlacement = { x: r(pos.x), y: r(pos.y), w: item.size.w, h: item.size.h, translate: { x: r(pos.x - item.zero.x), y: r(pos.y - item.zero.y) }, attached };
        out.set(item.id, placement);
        return placement;
    };
    for (const item of items) resolve(item, new Set());
    return out;
}
