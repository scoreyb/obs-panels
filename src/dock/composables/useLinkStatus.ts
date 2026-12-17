import { onBeforeUnmount, ref, type Ref } from 'vue';
import type { Dock } from '../Dock';

const LINK_TIMEOUT = 7000;
const LINK_GRACE = 5000;
const PING_MS = 2000;

/**
 * Pings the view every two seconds. `failed` turns true when it stops answering (after a grace period at
 * start-up) and back to false once it answers again; while the view is connected there is nothing to show.
 */
export function useLinkStatus(dock: Dock): Ref<boolean> {
    const failed = ref(false);
    const startedAt = Date.now();
    const timer = setInterval(() => {
        dock.ping();
        const now = Date.now();
        const last = dock.lastPong();
        const answering = last && now - last < LINK_TIMEOUT;
        failed.value = !(answering || now - startedAt < LINK_GRACE);
    }, PING_MS);
    onBeforeUnmount(() => clearInterval(timer));
    return failed;
}
