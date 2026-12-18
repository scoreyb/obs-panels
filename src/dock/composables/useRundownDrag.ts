import { onBeforeUnmount, shallowRef, type ShallowRef } from 'vue';
import { autoScrollSpeed } from '../model/autoScrollSpeed';
import { dropPosition } from '../model/dropPosition';
import type { RundownDrag } from '../RundownDrag';

const START_PX = 4;

/**
 * Pointer-based reordering of the rundown (no HTML5 drag and drop, so it works in OBS's browser dock): press on a card's handle
 * and move; the list scrolls when the pointer nears its edges; Esc or a cancelled pointer puts everything back; releasing commits
 * once. `ids` are the cards shown, top to bottom; `commit` gets the dragged id and the id it should go before (null: the end).
 */
export function useRundownDrag(ids: () => string[], commit: (id: string, beforeId: string | null) => void): { drag: ShallowRef<RundownDrag | null>; start(e: PointerEvent, id: string): void } {
    const drag = shallowRef<RundownDrag | null>(null);
    let stop: (() => void) | null = null;

    const cardOf = (id: string) => document.querySelector<HTMLElement>(`.card[data-id="${CSS.escape(id)}"]`);

    function start(e: PointerEvent, id: string) {
        if (e.button !== 0 || stop) return;
        e.preventDefault();
        const order = ids();
        const from = order.indexOf(id);
        const el = cardOf(id);
        if (from < 0 || !el) return;
        const y0 = e.clientY;
        let lastY = y0;
        let active = false;
        let raf = 0;
        let mids: number[] = [];
        let grab = 0;
        let box = el.getBoundingClientRect();

        const activate = () => {
            active = true;
            box = el.getBoundingClientRect();
            grab = y0 - box.top;
            mids = order.filter((o) => o !== id).map((o) => {
                const r = cardOf(o)!.getBoundingClientRect();
                return r.top + window.scrollY + r.height / 2;
            });
            document.body.classList.add('dragging-card');
            raf = requestAnimationFrame(frame);
        };
        const update = () => {
            const top = lastY - grab;
            const to = dropPosition(mids, top + box.height / 2 + window.scrollY);
            drag.value = { id, to, left: box.left, top, width: box.width, height: box.height };
        };
        const frame = () => {
            const top = document.querySelector('.sticky-top')?.getBoundingClientRect().bottom ?? 0;
            const bottom = document.querySelector('.foot')?.getBoundingClientRect().top ?? window.innerHeight;
            const speed = autoScrollSpeed(lastY, top, bottom);
            if (speed) window.scrollBy(0, speed);
            update();
            raf = requestAnimationFrame(frame);
        };
        const move = (ev: PointerEvent) => {
            lastY = ev.clientY;
            if (!active && Math.abs(lastY - y0) >= START_PX) activate();
            if (active) update();
        };
        const finish = (ok: boolean) => {
            const d = drag.value;
            stop?.();
            if (!ok || !d) return;
            const others = order.filter((o) => o !== id);
            if (d.to !== from) commit(id, others[d.to] ?? null);
        };
        const up = () => finish(true);
        const cancel = () => finish(false);
        const key = (ev: KeyboardEvent) => {
            if (ev.key === 'Escape') {
                ev.preventDefault();
                finish(false);
            }
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
        window.addEventListener('pointercancel', cancel);
        window.addEventListener('keydown', key);
        stop = () => {
            cancelAnimationFrame(raf);
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', up);
            window.removeEventListener('pointercancel', cancel);
            window.removeEventListener('keydown', key);
            document.body.classList.remove('dragging-card');
            drag.value = null;
            stop = null;
        };
    }

    onBeforeUnmount(() => stop?.());
    return { drag, start };
}
