import { inject } from 'vue';
import type { Dock } from '../Dock';
import { DockKey } from '../DockKey';

/** The dock the page provides (see useDockStore). */
export function useDock(): Dock {
    const dock = inject(DockKey);
    if (!dock) throw new Error('The dock is not provided');
    return dock;
}
