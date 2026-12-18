import { computed, ref, shallowRef, watch } from 'vue';
import type { Design } from '../../shared/design/Design';
import { normalizeDesign } from '../../shared/design/normalizeDesign';
import type { Anchor } from '../../shared/design/Anchor';
import { nearestAnchor } from '../../shared/design/nearestAnchor';
import { reanchorInPlace } from '../../shared/design/reanchorInPlace';
import type { DesignRef } from '../../shared/designref/DesignRef';
import { adoptDesign } from '../../shared/designref/adoptDesign';
import { nameForCustomDesign } from '../../shared/designref/nameForCustomDesign';
import { panelsUsing } from '../../shared/designref/panelsUsing';
import { sameLook } from '../../shared/designref/sameLook';
import { sameRef } from '../../shared/designref/sameRef';
import { saveCustomDesign } from '../../shared/designref/saveCustomDesign';
import type { AppState } from '../../shared/model/AppState';
import { exportDesignFile } from '../../shared/designfile/exportDesignFile';
import type { LibraryEntry } from '../../shared/model/LibraryEntry';
import type { Panel } from '../../shared/model/Panel';
import type { PanelContent } from '../../shared/model/PanelContent';
import { newId } from '../../shared/model/newId';
import { normalizeContent } from '../../shared/model/normalizeContent';
import { normalizeContentFor } from '../../shared/model/normalizeContentFor';
import { normalizeLibraryEntry } from '../../shared/model/normalizeLibraryEntry';
import { GENERIC_SAMPLE } from '../../shared/presets/GENERIC_SAMPLE';
import type { Preset } from '../../shared/presets/Preset';
import { applyDesign } from '../../shared/presets/applyDesign';
import { applyPreset } from '../../shared/presets/applyPreset';
import { getPreset } from '../../shared/presets/getPreset';
import { reconcilePresetId } from '../../shared/presets/reconcilePresetId';
import type { DesignAttach } from '../../shared/design/DesignAttach';
import type { PanelBoxInFrame } from '../../shared/design/PanelBoxInFrame';
import { detachLayout } from '../../shared/design/detachLayout';
import { inferDesignRef } from '../../shared/designref/inferDesignRef';
import { exportGroupFile } from '../../shared/designfile/exportGroupFile';
import type { GroupEntry } from '../../shared/group/GroupEntry';
import type { GroupMember } from '../../shared/group/GroupMember';
import type { GroupRef } from '../../shared/group/GroupRef';
import { attachToPanel } from '../../shared/group/attachToPanel';
import { findGroup } from '../../shared/group/findGroup';
import { normalizeGroupEntry } from '../../shared/group/normalizeGroupEntry';
import { StateStore } from '../../shared/sync/StateStore';
import type { Editor } from '../Editor';
import type { Ghost } from '../Ghost';
import type { GroupDraft } from '../GroupDraft';
import type { GroupUsePrompt } from '../GroupUsePrompt';
import type { NewMember } from '../NewMember';
import { instancesOf } from '../../shared/group/instancesOf';
import { syncGroupInstances } from '../../shared/group/syncGroupInstances';
import { removeMember } from '../../shared/group/removeMember';
import { moveMember } from '../../shared/group/moveMember';
import { newMemberId } from '../../shared/group/newMemberId';
import { MAX_GROUP_MEMBERS } from '../../shared/group/MAX_GROUP_MEMBERS';
import { History } from '../history/History';
import type { DraftSnapshot } from '../history/DraftSnapshot';
import { labelForPath } from '../history/labelForPath';
import { measureBoxes } from '../../view/measureBoxes';
import type { EditorNotice } from '../EditorNotice';
import type { EditorStatus } from '../EditorStatus';
import { INSPECTOR_TABS } from '../INSPECTOR_TABS';
import type { InspectorTab } from '../InspectorTab';
import type { MutateOptions } from '../MutateOptions';
import type { StageMode } from '../StageMode';
import type { UsePrompt } from '../UsePrompt';
import type { UseChoice } from '../UseChoice';
import { changedContentKeys } from '../model/changedContentKeys';
import { copyContentKeys } from '../model/copyContentKeys';
import { setPath } from '../model/setPath';
import { stressContent } from '../model/stressContent';

const GHOSTS_KEY = 'obsPanels.editor.ghosts';
/** the group instance the draft and its ghosts count as on the stage */
const STAGE_INSTANCE = 'stage';
const SNAP_KEY = 'obsPanels.editor.snap';
const TAB_KEY = 'obsPanels.editor.tab';
const LIVE_DELAY_MS = 80;

function readSession(key: string): string | null {
    try {
        return sessionStorage.getItem(key);
    } catch (e) {
        return null;
    }
}
function writeSession(key: string, value: string) {
    try {
        sessionStorage.setItem(key, value);
    } catch (e) {
        /* storage unavailable */
    }
}
const SEED_KEY = 'obsPanels.editor.seed';
/** the design a new group starts from: handed over by the page that asked for it (see newGroup), else a blank Classic */
function takeSeed(): { name: string; member: GroupMember } {
    let raw: { name?: unknown; design?: unknown; content?: unknown } = {};
    try {
        raw = JSON.parse(readSession(SEED_KEY) || '{}') || {};
        sessionStorage.removeItem(SEED_KEY);
    } catch (e) {
        raw = {};
    }
    const classic = getPreset('classic');
    const design = raw.design ? normalizeDesign(raw.design) : structuredClone(classic.design);
    const sample = raw.design ? ((raw.content as Partial<PanelContent>) ?? null) : classic.sampleContent;
    const name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : 'Member 1';
    return { name: 'New group', member: { memberId: 'm1', name, design, sampleContent: normalizeContentFor(design, sample ?? GENERIC_SAMPLE) } };
}
function readStorage(key: string): string | null {
    try {
        return localStorage.getItem(key);
    } catch (e) {
        return null; // storage unavailable
    }
}
function writeStorage(key: string, value: string) {
    try {
        localStorage.setItem(key, value);
    } catch (e) {
        /* storage unavailable */
    }
}

/**
 * Creates the editor: the shared state store plus the draft (name, design, sample content) and the editor's own view state.
 * The draft's design and content are shallow refs: they are replaced (normalised) on every change, so nothing inside them
 * is reactive, which lets a drag move the panel without rebuilding it.
 */
export function useEditorStore(): Editor {
    const notice = ref<EditorNotice | null>(null);
    const store: StateStore = new StateStore('editor', {
        onState(s) {
            state.value = s;
        },
        onError: (message) => (notice.value = { kind: 'text', message }),
    });
    const state = shallowRef(store.state);

    // ---- the draft ----
    const query = new URLSearchParams(location.search);
    const wanted = query.get('panel');
    // a group (?group=<saved id>, preset:<id> or new) is edited member by member: the draft is the member that is open. With ?panel= as
    // well, that dock panel is the one the editor was opened from (its member is the one that is open)
    const groupParam = query.get('group');
    const found = wanted ? state.value.panels.find((p) => p.id === wanted) : undefined;
    const source = groupParam ? undefined : found;
    const groupPanel = groupParam ? found : undefined;
    const panelId = source ? source.id : null;
    if (wanted && !found) notice.value = { kind: 'missing-panel' };
    const groupRef: GroupRef | null = groupParam && groupParam !== 'new' ? (groupParam.startsWith('preset:') ? { kind: 'preset', id: groupParam.slice(7) } : { kind: 'custom', id: groupParam }) : null;
    const seed = groupParam === 'new' ? takeSeed() : null;
    const groupSource = groupRef ? findGroup(state.value, groupRef) : seed ? { id: '', name: seed.name, members: [seed.member] } : null;
    if (groupParam && !groupSource) notice.value = { kind: 'missing-group' };
    const groupMode = !!groupSource;
    const classic = getPreset('classic');
    const draftMembers = shallowRef<{ memberId: string; name: string; slot: string; design: Design; content: PanelContent }[]>(
        (groupSource?.members ?? []).map((m) => ({ memberId: m.memberId, name: m.name, slot: m.slot ?? '', design: structuredClone(m.design), content: normalizeContentFor(m.design, m.sampleContent || GENERIC_SAMPLE) })),
    );
    const openMember = groupPanel?.group && draftMembers.value.some((m) => m.memberId === groupPanel.group!.memberId) ? groupPanel.group.memberId : (draftMembers.value[0]?.memberId ?? '');
    const activeMember = ref(openMember);
    const groupOrigin = ref<GroupRef | null>(groupSource ? groupRef : null);
    const first = draftMembers.value.find((m) => m.memberId === openMember);
    const groupPrompt = ref<GroupUsePrompt | null>(null);
    /** asked before leaving a group that has unsaved changes (the page is replaced); the thing to do afterwards waits here */
    const leavePrompt = ref(false);
    let pendingLeave: (() => void) | null = null;
    // ?preset=<id> or ?entry=<saved design id> opens that look as a new design (what picking it while editing a group does)
    const startEntry = !groupParam && !wanted ? state.value.designs.find((d) => d.id === query.get('entry')) : undefined;
    const startPreset = !groupParam && !wanted && !startEntry && query.has('preset') ? getPreset(query.get('preset') ?? '') : undefined;
    const name = ref(groupSource ? groupSource.name : source ? source.name : startEntry ? startEntry.name : startPreset ? startPreset.name : 'Untitled design');
    const design = shallowRef<Design>(first ? first.design : source ? structuredClone(source.design) : structuredClone(startEntry ? startEntry.design : (startPreset ?? classic).design));
    const content = shallowRef<PanelContent>(first ? first.content : source ? structuredClone(source.content) : startEntry ? normalizeContentFor(startEntry.design, startEntry.sampleContent || GENERIC_SAMPLE) : normalizeContent((startPreset ?? classic).sampleContent));
    let dirty = false;
    let nameTouched = false;
    /** the design the draft started from; Save design updates it when it is a saved design */
    const origin = ref<DesignRef | null>(source ? source.designRef : startEntry ? { kind: 'custom', id: startEntry.id } : { kind: 'preset', id: (startPreset ?? classic).id });
    const savedCount = ref(0);
    const usePrompt = ref<UsePrompt | null>(null);
    const anchorNote = ref<Anchor | null>(null);
    let liveTimer: ReturnType<typeof setTimeout> | undefined;
    /** content the editor changed (title, subtitle, body, param:<id>): only these are copied to the panel */
    const edited = new Set<string>();

    // ---- view state ----
    const status = ref<EditorStatus>(panelId ? 'editing' : 'new');
    const savedName = ref('');
    const live = ref(false);
    const stress = ref(false);
    const snapOn = ref(readStorage(SNAP_KEY) !== '0');
    const mode = ref<StageMode>('scene');
    const resolvedBox = shallowRef<PanelBoxInFrame | null>(null);
    // ---- ghosts: the panels the draft can be positioned against, drawn dimmed ----
    const ghostsMode = query.has('ghosts');
    const readToggled = (): string[] => {
        try {
            const v = JSON.parse(readSession(GHOSTS_KEY) || '[]');
            return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
        } catch (e) {
            return [];
        }
    };
    const ghostOn = ref<string[]>(groupPanel ? draftMembers.value.filter((m) => m.memberId !== openMember).map((m) => m.memberId) : readToggled());
    watch(ghostOn, (v) => writeSession(GHOSTS_KEY, JSON.stringify(v)), { deep: true });
    const ghostOf = (key: string, p: Panel): Ghost => ({ key, name: p.name, panel: { ...p, id: 'ghost:' + key, display: true, group: stageGroup(key) } });
    const ghosts = computed<Ghost[]>(() => {
        if (groupMode) {
            return draftMembers.value.filter((m) => m.memberId !== activeMember.value).map((m) => ghostOf(m.memberId, { id: '', name: m.name, display: true, autoHide: 0, shownAt: null, toolState: {}, designRef: null, design: m.design, content: m.content }));
        }
        if (source?.group) return state.value.panels.filter((p) => p.id !== panelId && p.group?.instanceId === source.group!.instanceId).map((p) => ghostOf(p.group!.memberId, p));
        // other dock panels (that are not in a group) are offered with ?ghosts=1
        if (panelId && ghostsMode && !source?.group) return state.value.panels.filter((p) => p.id !== panelId && !p.group).map((p) => ghostOf('panel:' + p.id, p));
        return [];
    });
    const saved = readStorage(TAB_KEY);
    const wantedTab = query.get('tab');
    const validTab = (t: string | null): t is InspectorTab => INSPECTOR_TABS.includes(t as InspectorTab) && (t !== 'group' || groupMode);
    const tab = ref<InspectorTab>(validTab(wantedTab) ? wantedTab : validTab(saved) ? saved : 'style');
    const tabFocus = ref(0);
    const playTick = ref(0);
    const outTick = ref(0);
    /** the state the stage shows instead of the one that holds now (null: the one that holds; -1: none) */
    const previewState = ref<number | null>(null);
    /** tools (a countdown...) count from the last time the preview was played */
    const previewAt = ref(Date.now());
    watch(snapOn, (on) => writeStorage(SNAP_KEY, on ? '1' : '0'));
    watch(tab, (id) => writeStorage(TAB_KEY, id));

    const autoHide = computed(() => (panelId && state.value.panels.find((p) => p.id === panelId)?.autoHide) || 0);
    /** the key other panels' attachments know the draft by, and the group instance the stage lays the draft and its ghosts out in */
    const draftKey = groupMode ? activeMember : ref(source?.group ? source.group.memberId : 'draft');
    const stageGroup = (memberId: string) => ({ instanceId: STAGE_INSTANCE, groupRef: { kind: 'custom' as const, id: STAGE_INSTANCE }, memberId });
    const preview = computed<Panel>(() => ({
        id: 'draft',
        group: stageGroup(draftKey.value),
        name: 'draft',
        display: true,
        autoHide: autoHide.value,
        shownAt: previewAt.value,
        toolState: {},
        designRef: null,
        design: design.value,
        content: { ...(stress.value ? stressContent(content.value) : content.value), toolSettings: {} },
    }));
    function refreshStatus() {
        if (dirty) status.value = live.value && panelId ? 'live-unsaved' : 'unsaved';
    }

    // ---- undo and redo: snapshots of the draft (the design and content, and in a group every member), taken before each change ----
    const hist = new History<DraftSnapshot>();
    /** bumped whenever the history changes, so the labels below update */
    const histVersion = ref(0);
    const undoLabel = computed(() => (histVersion.value, hist.undoLabel()));
    const redoLabel = computed(() => (histVersion.value, hist.redoLabel()));
    function snap(): DraftSnapshot {
        flushMember();
        return structuredClone({ name: name.value, design: design.value, content: content.value, members: groupMode ? draftMembers.value : null, active: activeMember.value });
    }
    /**
     * Make a change that can be undone. `key` joins changes that follow each other closely (a slider drag, typing, arrow nudges) into
     * one step. A change that turned out to change nothing is not recorded.
     */
    function tracked<R>(label: string, key: string | undefined, change: () => R): R {
        const now = Date.now();
        if (hist.joins(key, now)) {
            const r = change();
            hist.touch(now);
            histVersion.value++;
            return r;
        }
        const before = snap();
        const r = change();
        recordIfChanged(before, label, key, now);
        return r;
    }
    function recordIfChanged(before: DraftSnapshot, label: string, key: string | undefined, now: number) {
        if (JSON.stringify(before) === JSON.stringify(snap())) return;
        hist.record(before, label, key, now);
        histVersion.value++;
    }
    /** put a snapshot back as the draft */
    function applySnapshot(from: DraftSnapshot) {
        const s = structuredClone(from);
        name.value = s.name;
        if (groupMode && s.members) {
            draftMembers.value = s.members;
            const m = s.members.find((x) => x.memberId === s.active) ?? s.members[0];
            activeMember.value = m.memberId;
            design.value = m.design;
            content.value = m.content;
        } else {
            design.value = s.design;
            content.value = s.content;
        }
        resolvedBox.value = null;
        anchorNote.value = null;
        dirty = true;
        refreshStatus();
        if (live.value && panelId) {
            clearTimeout(liveTimer);
            liveTimer = setTimeout(pushToPanel, LIVE_DELAY_MS, false);
        }
    }
    function stepHistory(redo: boolean) {
        // what is put on the other stack remembers the member the change was made to, so undoing and redoing both open it
        const current = snap();
        const next = redo ? hist.peekRedo() : hist.peekUndo();
        if (next) current.active = next.active;
        const r = redo ? hist.redo(current) : hist.undo(current);
        if (!r) return;
        applySnapshot(r.state);
        histVersion.value++;
    }
    /** a stage drag in progress: the state from before it started (one drag is one step) */
    let dragFrom: DraftSnapshot | null = null;
    function endDrag(label: string) {
        const before = dragFrom;
        dragFrom = null;
        if (before) recordIfChanged(before, label, undefined, Date.now());
    }

    function replay() {
        previewAt.value = Date.now();
        playTick.value++;
    }

    /** Normalise the draft, then (optionally) replay the entrance or push the change to the panel. */
    function commit({ replay: again = false }: MutateOptions = {}) {
        design.value = reconcilePresetId(normalizeDesign(design.value));
        content.value = normalizeContentFor(design.value, content.value);
        dirty = true;
        refreshStatus();
        if (again) replay();
        if (live.value && panelId) {
            clearTimeout(liveTimer);
            liveTimer = setTimeout(pushToPanel, LIVE_DELAY_MS, false);
        }
    }

    function mutate(fn: (d: Design) => void, options: MutateOptions = {}) {
        tracked(options.label ?? 'Change', options.key ?? options.label, () => {
            notice.value = null;
            fn(design.value);
            commit(options);
        });
    }

    function mutateContent(fn: (c: PanelContent) => void) {
        tracked('Sample text', 'content', () => {
            notice.value = null;
            const before = structuredClone(content.value);
            fn(content.value);
            const after = normalizeContentFor(design.value, content.value);
            for (const k of changedContentKeys(before, after)) edited.add(k);
            commit();
        });
    }

    function pushToPanel(withName: boolean): boolean {
        if (!store.state.panels.some((p) => p.id === panelId)) {
            notice.value = { kind: 'panel-deleted' };
            return false;
        }
        store.update((s) => {
            const p = s.panels.find((x) => x.id === panelId)!;
            writeDesign(s, p);
            copyContentKeys(p.content, content.value, edited);
            if (withName) p.name = name.value.trim() || p.name;
        });
        return true;
    }

    /**
     * The draft's design goes onto the panel as it is (an attachment included). When the draft is attached to a dock panel that is not
     * in its group, both join a new saved group first.
     */
    function writeDesign(s: AppState, p: Panel) {
        const to = design.value.layout.attach?.to;
        p.design = to?.startsWith('panel:') ? attachToPanel(s, p.id, to.slice(6), design.value) : structuredClone(design.value);
        p.designRef = inferDesignRef(p.design, s.designs);
        if (!p.group) delete p.design.layout.attach;
    }
    /** this panel keeps its own design (it is part of a group, or attached): save it to the panel, not to the library */
    function saveToPanelOnly() {
        store.update((s) => {
            const p = syncPanel(s);
            if (p) writeDesign(s, p);
        });
        status.value = 'saved-panel';
    }

    /** the member being edited goes back into the list of members (before switching, saving or exporting) */
    function flushMember() {
        if (!groupMode) return;
        draftMembers.value = draftMembers.value.map((m) => (m.memberId === activeMember.value ? { ...m, design: design.value, content: content.value } : m));
    }
    function groupMembersNow(): GroupMember[] {
        flushMember();
        return draftMembers.value.map((m) => ({ memberId: m.memberId, name: m.name, design: m.design, sampleContent: m.content, ...(m.slot ? { slot: m.slot } : {}) }));
    }
    /** run `go` (which replaces the page), after asking when a group would lose unsaved changes */
    function leaving(go: () => void) {
        if (groupMode && dirty) {
            pendingLeave = go;
            leavePrompt.value = true;
        } else go();
    }
    /** a new group whose first member is the design being edited (handed over to the next page load) */
    function startNewGroup() {
        flushMember();
        writeSession(SEED_KEY, JSON.stringify({ name: groupMode ? (draftMembers.value.find((m) => m.memberId === activeMember.value)?.name ?? '') : nameTouched ? name.value : '', design: design.value, content: content.value }));
        location.href = 'editor.html?group=new';
    }
    const goTo = (url: string) => () => {
        location.href = url;
    };

    /** the draft's members as panels in one group instance (to measure where they sit together) */
    function memberPanels(): Panel[] {
        return draftMembers.value.map((m) => ({ id: m.memberId, name: m.name, display: true, autoHide: 0, shownAt: null, toolState: {}, designRef: null, design: m.design, content: m.content, group: stageGroup(m.memberId) }));
    }
    /** where the panels in `instances` sit now, by panel id (only worked out when a panel is about to leave its group) */
    async function boxesFor(instances: string[], members: GroupMember[]) {
        const mine = store.state.panels.filter((p) => p.group && instances.includes(p.group.instanceId));
        if (!mine.some((p) => !members.some((m) => m.memberId === p.group!.memberId))) return undefined;
        return measureBoxes(mine);
    }
    /**
     * Save the whole group. A saved group is updated in place, and every dock instance of it follows (new members appear hidden, removed
     * ones leave the group). A built-in group is never changed: the draft becomes a new saved group, and then you choose which dock
     * instances use it.
     */
    async function saveGroup() {
        const members = groupMembersNow();
        const ref = groupOrigin.value;
        const preset = ref?.kind === 'preset';
        const typed = name.value.trim();
        const presetName = preset ? findGroup(store.state, ref!)?.name : undefined;
        const title = preset ? (typed && typed !== presetName ? typed : (presetName ?? 'Group') + ' (custom)') : typed || 'Untitled group';
        const existing = !preset && ref ? store.state.groups.find((g) => g.id === ref.id) : undefined;
        const instances = existing ? instancesOf(store.state, ref!) : [];
        const entry = normalizeGroupEntry({ id: existing?.id, name: existing ? typed || existing.name : title, members, createdAt: existing?.createdAt });
        const boxes = await boxesFor(instances, entry.members);
        const result: GroupRef = { kind: 'custom', id: entry.id };
        let updated = 0;
        store.update((s) => {
            const at = s.groups.find((g) => g.id === entry.id);
            if (at) Object.assign(at, { name: entry.name, members: entry.members });
            else s.groups.push(entry);
            if (existing) updated = syncGroupInstances(s, result, result, entry.members, undefined, boxes);
        });
        if (preset) {
            const count = instancesOf(store.state, ref!).length;
            const hasPanel = !!groupPanel?.group && groupPanel.group.groupRef.kind === 'preset' && groupPanel.group.groupRef.id === ref!.id;
            if (count) groupPrompt.value = { groupId: entry.id, presetId: ref!.id, presetName: presetName ?? '', count, hasPanel };
        }
        groupOrigin.value = result;
        name.value = entry.name;
        savedCount.value = updated;
        savedName.value = entry.name;
        status.value = 'saved-group';
        dirty = false;
    }
    /** the answer to the groupPrompt: switch this panel's instance, every instance of the built-in group, or none */
    async function resolveGroupUse(choice: UseChoice) {
        const ask = groupPrompt.value;
        groupPrompt.value = null;
        const entry = ask && store.state.groups.find((g) => g.id === ask.groupId);
        if (!ask || !entry || choice === 'none') return;
        const from: GroupRef = { kind: 'preset', id: ask.presetId };
        const instances = choice === 'all' ? instancesOf(store.state, from) : groupPanel?.group ? [groupPanel.group.instanceId] : [];
        const boxes = await boxesFor(instances, entry.members);
        let updated = 0;
        store.update((s) => {
            updated = syncGroupInstances(s, from, { kind: 'custom', id: entry.id }, entry.members, instances, boxes);
        });
        savedCount.value = updated;
    }
    /** a member's design, content and name changed or members came and went: the group is unsaved */
    function touch() {
        dirty = true;
        refreshStatus();
    }
    function activate(memberId: string) {
        const m = draftMembers.value.find((x) => x.memberId === memberId);
        if (!m) return;
        activeMember.value = memberId;
        design.value = m.design;
        content.value = m.content;
        resolvedBox.value = null;
        edited.clear();
        // no replay: choosing a member shows it as it is (Preview in / out still animate)
    }
    function patchMember(memberId: string, patch: { name?: string; slot?: string }) {
        const slot = patch.slot !== undefined;
        tracked(slot ? 'Slot' : 'Rename member', (slot ? 'slot:' : 'rename:') + memberId, () => {
            draftMembers.value = draftMembers.value.map((m) => (m.memberId === memberId ? { ...m, ...patch } : m));
            touch();
        });
    }
    function addMember(m: NewMember) {
        if (!groupMode || draftMembers.value.length >= MAX_GROUP_MEMBERS) return;
        tracked('Add member', undefined, () => addMemberNow(m));
    }
    function addMemberNow(m: NewMember) {
        flushMember();
        const memberId = newMemberId(draftMembers.value.map((x) => x.memberId));
        const d = normalizeDesign(structuredClone(m.design));
        draftMembers.value = [...draftMembers.value, { memberId, name: m.name.trim() || 'Member ' + (draftMembers.value.length + 1), slot: '', design: d, content: normalizeContentFor(d, m.sampleContent ?? GENERIC_SAMPLE) }];
        touch();
        activate(memberId);
    }
    async function dropMember(memberId: string) {
        if (!groupMode || draftMembers.value.length < 2) return;
        const before = snap();
        const boxes = new Map([...(await measureBoxes(memberPanels()))].map(([id, b]) => [id, b]));
        draftMembers.value = removeMember(draftMembers.value, memberId, boxes);
        touch();
        recordIfChanged(before, 'Remove member', undefined, Date.now());
        if (activeMember.value === memberId) activate(draftMembers.value[0].memberId);
        else {
            // the open member may have lost its attachment
            const m = draftMembers.value.find((x) => x.memberId === activeMember.value)!;
            design.value = m.design;
        }
    }
    function switchMember(memberId: string) {
        if (!groupMode || memberId === activeMember.value) return;
        flushMember();
        activate(memberId);
    }

    /** the name for a new custom design: the name field, but a panel's own name is not a design name */
    function designTitle(presetName: string | null): string {
        if (panelId && !nameTouched) return presetName ? nameForCustomDesign('', presetName) : name.value.trim() || 'Untitled design';
        return nameForCustomDesign(name.value, presetName);
    }
    /** the panel's name and the content the editor changed, copied to the panel being edited */
    function syncPanel(s: AppState) {
        const p = s.panels.find((x) => x.id === panelId);
        if (!p) return null;
        p.name = name.value.trim() || p.name;
        copyContentKeys(p.content, content.value, edited);
        return p;
    }
    const library = computed(() => state.value.designs);
    const hasEntry = (id: string) => store.state.designs.some((d) => d.id === id);

    /** a saved design is edited: it and every panel that uses it get the draft */
    function saveToEntry(id: string) {
        let result = { id, updated: 0 };
        store.update((s) => {
            result = saveCustomDesign(s, { id, name: panelId ? undefined : designTitle(null), design: design.value, sampleContent: content.value });
            const p = syncPanel(s);
            if (p && !sameRef(p.designRef, { kind: 'custom', id })) {
                adoptDesign(p, s.designs.find((d) => d.id === id)!.design, { kind: 'custom', id });
                result.updated++;
            }
        });
        savedCount.value = result.updated;
        status.value = panelId ? 'saved-updated' : result.updated ? 'saved-updated' : 'saved-design';
    }

    /** the draft is a preset's or has no design of its own: it becomes a new custom design */
    function saveAsCustom() {
        const preset = origin.value?.kind === 'preset' ? getPreset(origin.value.id) : null;
        if (panelId && preset && sameLook(design.value, preset.design)) {
            // nothing changed: the panel simply uses the preset
            store.update((s) => {
                const p = syncPanel(s);
                if (p) adoptDesign(p, preset.design, { kind: 'preset', id: preset.id });
            });
            status.value = 'saved-panel';
            return;
        }
        const title = designTitle(preset ? preset.name : null);
        let id = '';
        store.update((s) => {
            id = saveCustomDesign(s, { design: design.value, name: title, sampleContent: content.value }).id;
            const p = syncPanel(s);
            if (p && !preset) adoptDesign(p, s.designs.find((d) => d.id === id)!.design, { kind: 'custom', id });
        });
        const was = origin.value;
        origin.value = { kind: 'custom', id };
        savedName.value = title;
        if (panelId && preset && was) {
            usePrompt.value = { entryId: id, presetId: preset.id, presetName: preset.name, count: panelsUsing(store.state.panels, was).length };
            status.value = 'saved-design';
        } else status.value = panelId ? 'saved-panel' : 'saved-design';
    }

    function entryFor(title: string): LibraryEntry {
        return normalizeLibraryEntry({ id: newId(), name: title, design: design.value, sampleContent: content.value, createdAt: Date.now() });
    }

    function replaceDesign(next: Design, sample: Partial<PanelContent>, preset: Preset | null, entryName = preset?.name) {
        // content is kept when editing a panel; a new design adopts the sample content
        const tmp = { design: design.value, content: panelId ? content.value : ({} as PanelContent) } as Panel;
        if (preset) applyPreset(tmp, preset.id);
        else applyDesign(tmp, next, sample);
        design.value = tmp.design;
        content.value = normalizeContent(tmp.content);
        if (!panelId && !nameTouched && entryName) name.value = entryName;
        commit({ replay: true });
    }

    return {
        panelId,
        groupMode,
        name,
        design,
        content,
        preview,
        library,
        origin,
        savedCount,
        usePrompt,
        anchorNote,
        notice,
        status,
        savedName,
        live,
        stress,
        snapOn,
        mode,
        tab,
        tabFocus,
        playTick,
        outTick,
        previewState,
        start() {
            store.start();
            dirty = false;
            status.value = panelId ? 'editing' : 'new';
        },
        set: (path, value, options) => mutate((d) => setPath(d, path, value), { label: labelForPath(path), key: 'set:' + path, ...options }),
        mutate,
        mutateContent,
        setOffset(x, y, final) {
            dragFrom ??= snap();
            // not reactive on purpose: the stage moves the element itself while dragging, and rebuilds once on release
            design.value.layout.offsetX = x;
            design.value.layout.offsetY = y;
            if (final) {
                commit();
                endDrag('Move');
            }
        },
        rename(value) {
            tracked(groupMode ? 'Rename group' : 'Rename design', 'name', () => {
                name.value = value;
                nameTouched = true;
                dirty = true;
                refreshStatus();
            });
        },
        undo: () => stepHistory(false),
        redo: () => stepHistory(true),
        undoLabel,
        redoLabel,
        setLive(on) {
            live.value = on;
            if (on && dirty) pushToPanel(false);
            refreshStatus();
        },
        fail: (n) => (notice.value = n),
        replay,
        previewOut: () => outTick.value++,
        openTab(id) {
            tab.value = id;
            tabFocus.value++;
        },
        pickPreset(p) {
            if (groupMode) {
                leaving(goTo('editor.html?preset=' + encodeURIComponent(p.id)));
                return;
            }
            origin.value = { kind: 'preset', id: p.id };
            tracked('Pick look', undefined, () => replaceDesign(p.design, p.sampleContent, p));
        },
        pickEntry(e) {
            if (groupMode) {
                leaving(goTo('editor.html?entry=' + encodeURIComponent(e.id)));
                return;
            }
            origin.value = { kind: 'custom', id: e.id };
            tracked('Pick design', undefined, () => replaceDesign(e.design, e.sampleContent || GENERIC_SAMPLE, null, e.name));
        },
        deleteEntry(id) {
            // panels keep their copy of the design but no longer belong to the deleted one
            store.update((s) => {
                s.designs = s.designs.filter((d) => d.id !== id);
                for (const p of s.panels) if (sameRef(p.designRef, { kind: 'custom', id })) p.designRef = null;
            });
            if (origin.value?.kind === 'custom' && origin.value.id === id) origin.value = null;
        },
        addEntry: (entry) => store.update((s) => { s.designs.push(entry); }),
        save() {
            clearTimeout(liveTimer);
            if (panelId && !store.state.panels.some((p) => p.id === panelId)) {
                notice.value = { kind: 'panel-deleted' };
                return;
            }
            usePrompt.value = null;
            const ref = origin.value;
            const own = panelId ? store.state.panels.find((p) => p.id === panelId) : undefined;
            if (groupMode) void saveGroup();
            else if (own?.group || design.value.layout.attach) saveToPanelOnly();
            else if (ref?.kind === 'custom' && hasEntry(ref.id)) saveToEntry(ref.id);
            else saveAsCustom();
            dirty = false;
        },
        resolveUse(choice) {
            const ask = usePrompt.value;
            usePrompt.value = null;
            if (!ask || choice === 'none') return;
            store.update((s) => {
                const entry = s.designs.find((d) => d.id === ask.entryId);
                if (!entry) return;
                const ref: DesignRef = { kind: 'custom', id: ask.entryId };
                const targets = choice === 'all' ? panelsUsing(s.panels, { kind: 'preset', id: ask.presetId }) : [];
                const mine = s.panels.find((p) => p.id === panelId);
                if (mine && !targets.includes(mine)) targets.push(mine);
                for (const p of targets) adoptDesign(p, entry.design, ref);
            });
            status.value = 'saved-panel';
        },
        duplicateDesign(title) {
            const clean = title.trim() || 'Untitled design';
            let id = '';
            store.update((s) => {
                id = saveCustomDesign(s, { design: design.value, name: clean, sampleContent: content.value }).id;
                const p = syncPanel(s);
                if (p) adoptDesign(p, s.designs.find((d) => d.id === id)!.design, { kind: 'custom', id });
            });
            origin.value = { kind: 'custom', id };
            savedName.value = clean;
            if (!panelId) {
                name.value = clean;
                nameTouched = true;
            }
            dirty = false;
            status.value = panelId ? 'saved-panel' : 'saved-design';
        },
        settle(box, attach = null) {
            const L = design.value.layout;
            if (L.kind === 'fullframe' || L.kind === 'ticker') {
                // anchor and offsets are worked out from the box (the anchor of these stays); a plain drop keeps the offsets as they were set
                if (L.attach || attach) design.value.layout = reanchorInPlace(L, L.anchor, box);
            } else {
                const anchor = nearestAnchor(box.x + box.w / 2, box.y + box.h / 2);
                const changed = anchor !== L.anchor;
                design.value.layout = reanchorInPlace(L, anchor, box);
                anchorNote.value = changed ? anchor : null;
            }
            // dropped against a ghost: attached to it; dropped anywhere else: an absolute position, wherever it was attached before
            if (attach) design.value.layout.attach = attach;
            else delete design.value.layout.attach;
            commit();
            // the end of a drag is one step (an arrow nudge was recorded as it happened)
            endDrag(attach ? 'Attach' : 'Move');
        },
        resolvedBox,
        ghosts,
        ghostOn,
        toggleGhost(key) {
            ghostOn.value = ghostOn.value.includes(key) ? ghostOn.value.filter((k) => k !== key) : [...ghostOn.value, key];
        },
        draftKey,
        groupDraft: groupMode
            ? computed<GroupDraft>(() => ({
                ref: groupOrigin.value,
                members: draftMembers.value.map((m) => ({ memberId: m.memberId, name: m.name, slot: m.slot, attachedTo: draftMembers.value.find((x) => x.memberId === m.design.layout.attach?.to)?.name ?? null })),
            }))
            : null,
        groupPrompt,
        resolveGroupUse,
        setMemberName: (id, value) => patchMember(id, { name: value.slice(0, 60) }),
        setMemberSlot: (id, value) => patchMember(id, { slot: value.trim().slice(0, 40) }),
        moveMember(id, by) {
            tracked('Reorder members', undefined, () => {
                flushMember();
                draftMembers.value = moveMember(draftMembers.value, id, by);
                touch();
            });
        },
        removeMember: dropMember,
        addMember,
        leavePrompt,
        resolveLeave(go) {
            leavePrompt.value = false;
            const next = pendingLeave;
            pendingLeave = null;
            if (go && next) {
                dirty = false;
                next();
            }
        },
        openPage: (url) => leaving(goTo(url)),
        newGroup() {
            leaving(startNewGroup);
        },
        duplicateGroup(title) {
            const members = groupMembersNow();
            const entry = normalizeGroupEntry({ name: title.trim() || name.value.trim() || 'Untitled group', members });
            store.update((s) => { s.groups.push(entry); });
            groupOrigin.value = { kind: 'custom', id: entry.id };
            name.value = entry.name;
            savedName.value = entry.name;
            savedCount.value = 0;
            status.value = 'saved-group';
            dirty = false;
        },
        activeMember,
        switchMember,
        slot: computed(() => draftMembers.value.find((m) => m.memberId === activeMember.value)?.slot ?? ''),
        setSlot: (value) => patchMember(activeMember.value, { slot: value.trim().slice(0, 40) }),
        attachTo(key) {
            if (key === null) {
                mutate((d) => { d.layout = detachLayout(d.layout, resolvedBox.value); }, { label: 'Detach' });
                return;
            }
            mutate((d) => {
                const a = d.layout.attach;
                d.layout.attach = { to: key, side: a?.side ?? 'above', align: a?.align ?? 'start', gap: a?.gap ?? 0 };
            }, { label: 'Attach' });
        },
        detach() {
            mutate((d) => { d.layout = detachLayout(d.layout, resolvedBox.value); }, { label: 'Detach' });
        },
        groups: computed(() => state.value.groups),
        deleteGroup(id) {
            // panels of the group stay, as plain members of a group that is no longer saved
            store.update((s) => { s.groups = s.groups.filter((g) => g.id !== id); });
        },
        addGroupEntry: (entry: GroupEntry) => store.update((s) => { s.groups.push(entry); }),
        saveAsPreset(title) {
            const clean = title.trim() || name.value.trim() || 'Untitled design';
            store.update((s) => { s.designs.push(entryFor(clean)); });
            savedName.value = clean;
            status.value = 'saved-preset';
        },
        exportFile() {
            if (groupMode) return exportGroupFile({ name: name.value, members: groupMembersNow() });
            return exportDesignFile({ name: name.value, design: design.value, sampleContent: content.value });
        },
    };
}
