import type { AppState } from './AppState';
import { STATE_SCHEMA } from './STATE_SCHEMA';

export function emptyState(): AppState {
    return { schema: STATE_SCHEMA, rev: 0, cue: 0, panels: [], designs: [], groups: [] };
}
