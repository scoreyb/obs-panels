// One timer for every panel on the page whose design has tools that change with time. It runs only while one of
// them is on screen, and each tick bumps the panel's `tick`, which its bound text reads to re-render in place.

import { onBeforeUnmount, ref, type Ref } from 'vue';

const INTERVAL_MS = 250;
const subscribers = new Set<() => boolean>();
let timer: ReturnType<typeof setInterval> | null = null;

function tick() {
    let visible = 0;
    for (const run of subscribers) if (run()) visible++;
    if (!visible) stop();
}

function stop() {
    if (timer !== null) clearInterval(timer);
    timer = null;
}

function wake() {
    if (subscribers.size && timer === null) timer = setInterval(tick, INTERVAL_MS);
}

/**
 * `enabled()` says whether this panel's values are changing right now (its tools tick and it is on screen).
 * `refresh()` re-renders the bound text straight away and makes sure the timer is running (call it when the panel
 * is shown or rebuilt).
 */
export function useToolTicker(enabled: () => boolean): { tick: Ref<number>; refresh(): void } {
    const count = ref(0);
    const run = () => {
        const on = enabled();
        if (on) count.value++;
        return on;
    };
    subscribers.add(run);
    onBeforeUnmount(() => subscribers.delete(run));
    return {
        tick: count,
        refresh() {
            if (enabled()) count.value++;
            wake();
        },
    };
}
