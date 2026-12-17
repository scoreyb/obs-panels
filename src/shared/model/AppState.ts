import type { GroupEntry } from '../group/GroupEntry';
import type { LibraryEntry } from './LibraryEntry';
import type { Panel } from './Panel';

/** The shared state document the dock, editor and view all hold. */
export interface AppState {
    /** format version; code never writes a lower one than it read */
    schema: number;
    /** timestamp-like revision, highest wins */
    rev: number;
    /** rundown position the search for the next cue starts from */
    cue: number;
    panels: Panel[];
    designs: LibraryEntry[];
    /** saved groups */
    groups: GroupEntry[];
}
