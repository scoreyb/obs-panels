import type { Design } from '../../shared/design/Design';

/** Whether two designs are the same look, whatever preset they started from. */
export function sameDesign(a: Design, b: Design): boolean {
    return JSON.stringify({ ...a, presetId: null }) === JSON.stringify({ ...b, presetId: null });
}
