import { computed, ref, shallowRef, watch } from 'vue';
import type { Design } from '../../shared/design/Design';
import { normalizeDesign } from '../../shared/design/normalizeDesign';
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
import { StateStore } from '../../shared/sync/StateStore';
import type { Editor } from '../Editor';
import type { EditorNotice } from '../EditorNotice';
import type { EditorStatus } from '../EditorStatus';
import { INSPECTOR_TABS } from '../INSPECTOR_TABS';
import type { InspectorTab } from '../InspectorTab';
import type { MutateOptions } from '../MutateOptions';
import type { StageMode } from '../StageMode';
import { changedContentKeys } from '../model/changedContentKeys';
import { copyContentKeys } from '../model/copyContentKeys';
import { setPath } from '../model/setPath';
import { stressContent } from '../model/stressContent';

const SNAP_KEY = 'obsPanels.editor.snap';
const TAB_KEY = 'obsPanels.editor.tab';
const LIVE_DELAY_MS = 80;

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
    const wanted = new URLSearchParams(location.search).get('panel');
    const source = wanted ? state.value.panels.find((p) => p.id === wanted) : undefined;
    const panelId = source ? source.id : null;
    if (wanted && !source) notice.value = { kind: 'missing-panel' };
    const classic = getPreset('classic');
    const name = ref(source ? source.name : 'Untitled design');
    const design = shallowRef<Design>(source ? structuredClone(source.design) : structuredClone(classic.design));
    const content = shallowRef<PanelContent>(source ? structuredClone(source.content) : normalizeContent(classic.sampleContent));
    let dirty = false;
    let nameTouched = false;
    let libraryId: string | null = null;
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
    const saved = readStorage(TAB_KEY);
    const tab = ref<InspectorTab>(INSPECTOR_TABS.includes(saved as InspectorTab) ? (saved as InspectorTab) : 'style');
    const tabFocus = ref(0);
    const playTick = ref(0);
    const outTick = ref(0);
    /** tools (a countdown...) count from the last time the preview was played */
    const previewAt = ref(Date.now());
    watch(snapOn, (on) => writeStorage(SNAP_KEY, on ? '1' : '0'));
    watch(tab, (id) => writeStorage(TAB_KEY, id));

    const autoHide = computed(() => (panelId && state.value.panels.find((p) => p.id === panelId)?.autoHide) || 0);
    const preview = computed<Panel>(() => ({
        id: 'draft',
        name: 'draft',
        display: true,
        autoHide: autoHide.value,
        shownAt: previewAt.value,
        toolState: {},
        design: design.value,
        content: stress.value ? stressContent(content.value) : content.value,
    }));
    const library = computed(() => state.value.designs);

    function refreshStatus() {
        if (dirty) status.value = live.value && panelId ? 'live-unsaved' : 'unsaved';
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
        notice.value = null;
        fn(design.value);
        commit(options);
    }

    function mutateContent(fn: (c: PanelContent) => void) {
        notice.value = null;
        const before = structuredClone(content.value);
        fn(content.value);
        const after = normalizeContentFor(design.value, content.value);
        for (const k of changedContentKeys(before, after)) edited.add(k);
        commit();
    }

    function pushToPanel(withName: boolean): boolean {
        if (!store.state.panels.some((p) => p.id === panelId)) {
            notice.value = { kind: 'panel-deleted' };
            return false;
        }
        store.update((s) => {
            const p = s.panels.find((x) => x.id === panelId)!;
            p.design = structuredClone(design.value);
            copyContentKeys(p.content, content.value, edited);
            if (withName) p.name = name.value.trim() || p.name;
        });
        return true;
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
        name,
        design,
        content,
        preview,
        library,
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
        start() {
            store.start();
            dirty = false;
            status.value = panelId ? 'editing' : 'new';
        },
        set: (path, value, options) => mutate((d) => setPath(d, path, value), options),
        mutate,
        mutateContent,
        setOffset(x, y, final) {
            // not reactive on purpose: the stage moves the element itself while dragging, and rebuilds once on release
            design.value.layout.offsetX = x;
            design.value.layout.offsetY = y;
            if (final) commit();
        },
        rename(value) {
            name.value = value;
            nameTouched = true;
            dirty = true;
            refreshStatus();
        },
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
        pickPreset: (p) => replaceDesign(p.design, p.sampleContent, p),
        pickEntry: (e) => replaceDesign(e.design, e.sampleContent || GENERIC_SAMPLE, null, e.name),
        deleteEntry: (id) => store.update((s) => { s.designs = s.designs.filter((d) => d.id !== id); }),
        addEntry: (entry) => store.update((s) => { s.designs.push(entry); }),
        save() {
            clearTimeout(liveTimer);
            if (panelId) {
                if (!pushToPanel(true)) return;
                dirty = false;
                status.value = 'saved-panel';
                return;
            }
            const title = name.value.trim() || 'Untitled design';
            store.update((s) => {
                const entry = s.designs.find((d) => d.id === libraryId);
                if (entry) Object.assign(entry, { name: title, design: { ...structuredClone(design.value), presetId: null }, sampleContent: normalizeContent(content.value) });
                else {
                    libraryId = newId();
                    s.designs.push(normalizeLibraryEntry({ id: libraryId, name: title, design: design.value, sampleContent: content.value, createdAt: Date.now() }));
                }
            });
            dirty = false;
            status.value = 'saved-design';
        },
        saveAsPreset(title) {
            const clean = title.trim() || name.value.trim() || 'Untitled design';
            store.update((s) => { s.designs.push(entryFor(clean)); });
            savedName.value = clean;
            status.value = 'saved-preset';
        },
        exportFile() {
            return exportDesignFile({ name: name.value, design: design.value, sampleContent: content.value });
        },
    };
}
