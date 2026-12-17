import type { Design } from '../design/Design';

/** Whether two designs are the same look, whatever preset they started from. */
export function sameLook(a: Design, b: Design): boolean {
    return JSON.stringify({ ...a, presetId: null }) === JSON.stringify({ ...b, presetId: null });
}
