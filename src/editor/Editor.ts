import type { ComputedRef, Ref, ShallowRef } from 'vue';
import type { Design } from '../shared/design/Design';
import type { LibraryEntry } from '../shared/model/LibraryEntry';
import type { Panel } from '../shared/model/Panel';
import type { PanelContent } from '../shared/model/PanelContent';
import type { Preset } from '../shared/presets/Preset';
import type { EditorNotice } from './EditorNotice';
import type { EditorStatus } from './EditorStatus';
import type { InspectorTab } from './InspectorTab';
import type { MutateOptions } from './MutateOptions';
import type { StageMode } from './StageMode';

/** What the editor's components work with: the draft (name, design, sample content) plus everything the controls can do to it. */
export interface Editor {
    /** the panel being edited (null: a new design) */
    panelId: string | null;
    name: Ref<string>;
    design: Readonly<ShallowRef<Design>>;
    content: Readonly<ShallowRef<PanelContent>>;
    /** the draft as the stage draws it (stress text included) */
    preview: ComputedRef<Panel>;
    /** the saved designs */
    library: ComputedRef<LibraryEntry[]>;
    notice: Ref<EditorNotice | null>;
    status: Ref<EditorStatus>;
    /** the name shown in the status after "Save as preset" */
    savedName: Ref<string>;
    live: Ref<boolean>;
    stress: Ref<boolean>;
    snapOn: Ref<boolean>;
    mode: Ref<StageMode>;
    tab: Ref<InspectorTab>;
    /** counts up when a tab is opened from elsewhere: the inspector then focuses its first control */
    tabFocus: Ref<number>;
    /** count up to ask the stage to play the entrance again / the exit */
    playTick: Ref<number>;
    outTick: Ref<number>;
    start(): void;
    /** change the design (a dotted path into it) */
    set(path: string, value: unknown, options?: MutateOptions): void;
    mutate(fn: (design: Design) => void, options?: MutateOptions): void;
    /** change the sample content (title, subtitle, lines, field values) */
    mutateContent(fn: (content: PanelContent) => void): void;
    /** the panel was dragged: `final` once the pointer is released */
    setOffset(x: number, y: number, final: boolean): void;
    rename(name: string): void;
    setLive(on: boolean): void;
    fail(notice: EditorNotice | null): void;
    replay(): void;
    previewOut(): void;
    openTab(tab: InspectorTab): void;
    pickPreset(preset: Preset): void;
    pickEntry(entry: LibraryEntry): void;
    deleteEntry(id: string): void;
    addEntry(entry: LibraryEntry): void;
    save(): void;
    saveAsPreset(name: string): void;
    /** the draft as an .obspanel file */
    exportFile(): string;
}
