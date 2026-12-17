import type { Ref, ShallowRef } from 'vue';
import type { AppState } from '../shared/model/AppState';
import type { GroupMember } from '../shared/group/GroupMember';
import type { GroupRef } from '../shared/group/GroupRef';
import type { GroupEntry } from '../shared/group/GroupEntry';
import type { LibraryEntry } from '../shared/model/LibraryEntry';
import type { Panel } from '../shared/model/Panel';
import type { DockFilter } from './DockFilter';

/** What the dock's components work with: the shared state plus everything the controls can do to it. */
export interface Dock {
    state: Readonly<ShallowRef<AppState>>;
    /** the expanded card */
    selected: Ref<string | null>;
    filter: Ref<DockFilter>;
    /** the message in the red banner ('' for none) */
    error: Ref<string>;
    /** Date.now(), refreshed twice a second (drives the countdown readouts) */
    now: Readonly<Ref<number>>;
    /** the last answer of the view, for the link status */
    lastPong(): number;
    start(): void;
    ping(): void;
    toggleSelected(id: string): void;
    toggleLive(id: string): void;
    /** change one panel; clears the error banner */
    edit(id: string, mutator: (panel: Panel) => void): void;
    duplicate(id: string): void;
    move(id: string, direction: -1 | 1): void;
    remove(id: string): void;
    addPanel(presetId: string): void;
    addFromDesign(entry: LibraryEntry): void;
    /** add a hidden panel per member of a group (one group instance) */
    addGroup(group: { members: GroupMember[] }, ref: GroupRef): void;
    /** the ticker entries the view reports to have on each ticker's track, by panel id */
    tickerPlaying: Readonly<ShallowRef<Map<string, { id: string; text: string }[]>>>;
    cueNext(): void;
    hideAll(): void;
    importAll(panels: Panel[], designs: LibraryEntry[], groups?: GroupEntry[]): void;
    clearAll(): void;
}
