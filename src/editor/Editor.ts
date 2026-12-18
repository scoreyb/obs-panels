import type { ComputedRef, Ref, ShallowRef } from 'vue';
import type { Anchor } from '../shared/design/Anchor';
import type { PanelBoxInFrame } from '../shared/design/PanelBoxInFrame';
import type { DesignRef } from '../shared/designref/DesignRef';
import type { Design } from '../shared/design/Design';
import type { LibraryEntry } from '../shared/model/LibraryEntry';
import type { Panel } from '../shared/model/Panel';
import type { PanelContent } from '../shared/model/PanelContent';
import type { Preset } from '../shared/presets/Preset';
import type { DesignAttach } from '../shared/design/DesignAttach';
import type { GroupEntry } from '../shared/group/GroupEntry';
import type { Ghost } from './Ghost';
import type { GroupDraft } from './GroupDraft';
import type { GroupUsePrompt } from './GroupUsePrompt';
import type { NewMember } from './NewMember';
import type { EditorNotice } from './EditorNotice';
import type { EditorStatus } from './EditorStatus';
import type { InspectorTab } from './InspectorTab';
import type { MutateOptions } from './MutateOptions';
import type { StageMode } from './StageMode';
import type { UseChoice } from './UseChoice';
import type { UsePrompt } from './UsePrompt';

/** What the editor's components work with: the draft (name, design, sample content) plus everything the controls can do to it. */
export interface Editor {
    /** the panel being edited (null: a new design) */
    panelId: string | null;
    /** a saved group is being edited (member by member) */
    groupMode: boolean;
    name: Ref<string>;
    design: Readonly<ShallowRef<Design>>;
    content: Readonly<ShallowRef<PanelContent>>;
    /** the draft as the stage draws it (stress text included) */
    preview: ComputedRef<Panel>;
    /** the saved designs */
    library: ComputedRef<LibraryEntry[]>;
    notice: Ref<EditorNotice | null>;
    status: Ref<EditorStatus>;
    /** the design the draft started from: a preset, or a saved design that Save design updates (null: neither) */
    origin: Ref<DesignRef | null>;
    /** the panels the last save updated */
    savedCount: Ref<number>;
    /** asked after Save design turned a preset into a custom design (null: nothing to ask) */
    usePrompt: Ref<UsePrompt | null>;
    /** the anchor the stage just moved the panel to (null: it did not change) */
    anchorNote: Ref<Anchor | null>;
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
    /** the state the stage shows instead of the one that holds now (null: the one that holds; -1: none, the panel's own text) */
    previewState: Ref<number | null>;
    /** undo / redo the last change to the draft (in a group: to any member, which then opens), with what each would undo */
    undo(): void;
    redo(): void;
    undoLabel: ComputedRef<string | null>;
    redoLabel: ComputedRef<string | null>;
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
    /** answer the usePrompt */
    resolveUse(choice: UseChoice): void;
    /** save the draft as a new custom design called `title`; the panel being edited (if any) switches to it */
    duplicateDesign(title: string): void;
    /** the panel was dropped at `box`: pick the nearest anchor, keeping it where it is; with `attach` it is attached to a ghost, without it any attachment goes */
    settle(box: PanelBoxInFrame, attach?: DesignAttach | null): void;
    /** where the stage has the draft now, in frame px (null until it is measured) */
    resolvedBox: ShallowRef<PanelBoxInFrame | null>;
    /** the other panels the draft can be positioned against; the toggled ones are drawn dimmed on the stage */
    ghosts: ComputedRef<Ghost[]>;
    ghostOn: Ref<string[]>;
    toggleGhost(key: string): void;
    /** the key the draft is known by in other panels' attachments */
    draftKey: Ref<string>;
    /** the group being edited (null when editing a panel or a new design) and the member that is open */
    groupDraft: ComputedRef<GroupDraft> | null;
    activeMember: Ref<string>;
    switchMember(memberId: string): void;
    /** the open member's slot ('' for none) and a way to change it */
    slot: ComputedRef<string>;
    setSlot(value: string): void;
    /** asked after Save turned a built-in group into a saved one (null: nothing to ask), and the answer */
    groupPrompt: Ref<GroupUsePrompt | null>;
    resolveGroupUse(choice: UseChoice): void;
    setMemberName(memberId: string, name: string): void;
    setMemberSlot(memberId: string, slot: string): void;
    moveMember(memberId: string, by: -1 | 1): void;
    /** remove a member: the ones attached to it stay where they are */
    removeMember(memberId: string): Promise<void>;
    addMember(member: NewMember): void;
    /** asked before leaving a group with unsaved changes (true: asking), and the answer */
    leavePrompt: Ref<boolean>;
    resolveLeave(go: boolean): void;
    /** go to another editor page (a group, say), asking first when a group would lose unsaved changes */
    openPage(url: string): void;
    /** open a new group (in a new page load) whose first member is the design being edited (carried over with its unsaved changes) */
    newGroup(): void;
    /** save the group being edited as a new saved group called `title` */
    duplicateGroup(title: string): void;
    /** attach the draft to the ghost with this key (keeping side, align and gap), or detach it (null) */
    attachTo(key: string | null): void;
    /** stop being attached, staying exactly where it is */
    detach(): void;
    groups: ComputedRef<GroupEntry[]>;
    deleteGroup(id: string): void;
    addGroupEntry(entry: GroupEntry): void;
    saveAsPreset(name: string): void;
    /** the draft as an .obspanel file */
    exportFile(): string;
}
