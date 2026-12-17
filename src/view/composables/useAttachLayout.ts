import { onBeforeUnmount, shallowRef, type ShallowRef } from 'vue';
import type { AttachItem } from '../../shared/layout/AttachItem';
import type { AttachPlacement } from '../../shared/layout/AttachPlacement';
import { resolveAttachLayout } from '../../shared/layout/resolveAttachLayout';
import type { AttachSubject } from '../AttachSubject';

/**
 * Positions the panels of groups. Each subject's size and zero-offset position are measured from the DOM (layout values, so
 * transforms and running animations do not matter), the pure resolver works out where everything goes, and `placements` holds the
 * result: bind `placement.translate` to the panel. Measured again (in a microtask after any change) whenever `refresh()` is called,
 * and whenever a slot or a panel box, or `root`, is resized. `root` is the positioned element the slots are measured in.
 */
export function useAttachLayout(subjects: () => AttachSubject[], root: () => HTMLElement | null): {
    placements: ShallowRef<Map<string, AttachPlacement>>;
    refresh(): void;
    /** measure and place right now (after the DOM has been updated) */
    now(): void;
} {
    const placements = shallowRef(new Map<string, AttachPlacement>());
    let queued = false;
    let observer: ResizeObserver | null = null;
    const watched = new Set<Element>();

    function measure() {
        queued = false;
        const items: AttachItem[] = [];
        const wanted = new Set<Element>();
        const rootEl = root();
        if (rootEl) wanted.add(rootEl);
        for (const s of subjects()) {
            const slot = s.slot();
            const box = slot?.firstElementChild as HTMLElement | null;
            if (!slot || !box || !box.isConnected) continue;
            wanted.add(slot);
            wanted.add(box);
            items.push({
                id: s.id,
                group: s.group,
                key: s.key,
                attach: s.attach,
                offset: s.offset,
                collapsed: s.collapsed,
                anchor: s.anchor,
                zero: { x: slot.offsetLeft + box.offsetLeft, y: slot.offsetTop + box.offsetTop },
                size: { w: box.offsetWidth, h: box.offsetHeight },
            });
        }
        if (typeof ResizeObserver !== 'undefined') {
            observer ??= new ResizeObserver(() => refresh());
            for (const el of watched) if (!wanted.has(el)) { observer.unobserve(el); watched.delete(el); }
            for (const el of wanted) if (!watched.has(el)) { observer.observe(el); watched.add(el); }
        }
        const next = resolveAttachLayout(items);
        const was = placements.value;
        const same = next.size === was.size && [...next].every(([id, p]) => {
            const o = was.get(id);
            return !!o && o.x === p.x && o.y === p.y && o.w === p.w && o.h === p.h && o.attached === p.attached;
        });
        if (!same) placements.value = next;
    }

    function refresh() {
        if (queued) return;
        queued = true;
        queueMicrotask(measure);
    }

    onBeforeUnmount(() => observer?.disconnect());
    return { placements, refresh, now: measure };
}
