import { nextTick, onBeforeUnmount, ref, shallowRef } from 'vue';
import type { LibraryEntry } from '../../shared/model/LibraryEntry';
import type { Panel } from '../../shared/model/Panel';
import { defaultPanel } from '../../shared/model/defaultPanel';
import { panelFromDesign } from '../../shared/model/panelFromDesign';
import type { PhaseReport } from '../../shared/sync/PhaseReport';
import type { AppState } from '../../shared/model/AppState';
import { cellsOf } from '../history/cellsOf';
import { History } from '../history/History';
import { StateStore } from '../../shared/sync/StateStore';
import type { Dock } from '../Dock';
import type { DockFilter } from '../DockFilter';
import { measureBoxes } from '../../view/measureBoxes';
import { addGroup } from '../mutations/addGroup';
import { dependentsOf } from '../../shared/group/dependentsOf';
import { cueNext } from '../mutations/cueNext';
import { duplicatePanel } from '../mutations/duplicatePanel';
import { hideAll } from '../mutations/hideAll';
import { movePanel } from '../mutations/movePanel';
import { movePanelBefore } from '../mutations/movePanelBefore';
import { toggleLock } from '../mutations/toggleLock';
import { removePanel } from '../mutations/removePanel';
import { toggleLive } from '../mutations/toggleLive';

const READOUT_MS = 500;
const TOAST_MS = 3000;

/** Creates the dock: the shared state store plus the dock's own view state (expanded card, filter, error banner). */
export function useDockStore(): Dock {
    const error = ref('');
    const selected = ref<string | null>(null);
    const filter = ref<DockFilter>('all');
    const now = ref(Date.now());
    const store: StateStore = new StateStore('dock', {
        onState(s) {
            state.value = s;
            if (selected.value && !s.panels.some((p) => p.id === selected.value)) selected.value = null;
        },
        onTicker(panelId, entries) {
            tickerPlaying.value = new Map(tickerPlaying.value).set(panelId, entries);
        },
        onPhases(report) {
            phases.value = { report, at: Date.now() };
        },
        onError: (message) => (error.value = message),
    });
    const phases = shallowRef<{ report: PhaseReport; at: number } | null>(null);
    const tickerPlaying = shallowRef(new Map<string, { id: string; text: string }[]>());
    const state = shallowRef(store.state);

    // undo and redo: the dock's own stacks (see History); every write the dock makes goes through `commit`
    const history = new History();
    const steps = shallowRef<{ undo: string | null; redo: string | null }>({ undo: null, redo: null });
    const toast = ref('');
    let toastTimer: ReturnType<typeof setTimeout> | undefined;
    const refreshSteps = () => (steps.value = { undo: history.next('undo'), redo: history.next('redo') });
    function say(message: string) {
        toast.value = message;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => (toast.value = ''), TOAST_MS);
    }
    onBeforeUnmount(() => clearTimeout(toastTimer));
    const nameOf = (id: string) => state.value.panels.find((p) => p.id === id)?.name ?? 'panel';
    /** write the state as one undo step */
    function commit(label: string, mutator: (draft: AppState) => void, coalesce = false) {
        const before = cellsOf(store.state);
        store.update(mutator);
        history.record(label, before, cellsOf(store.state), Date.now(), coalesce);
        refreshSteps();
    }
    function step(direction: 'undo' | 'redo') {
        const verdict = history.check(direction, store.state);
        if (verdict === 'empty') return;
        if (verdict === 'conflict') {
            history.drop(direction);
            say('Changed elsewhere — skipped');
        } else {
            store.update((draft) => history.apply(direction, draft));
        }
        refreshSteps();
    }

    const timer = setInterval(() => (now.value = Date.now()), READOUT_MS);
    onBeforeUnmount(() => clearInterval(timer));

    return {
        state,
        selected,
        filter,
        error,
        now,
        lastPong: () => store.link.lastPong,
        start() {
            store.start();
            store.ping();
        },
        ping: () => store.ping(),
        toggleSelected(id) {
            selected.value = selected.value === id ? null : id;
        },
        history: steps,
        toast,
        undo: () => step('undo'),
        redo: () => step('redo'),
        toggleLive: (id) => commit((state.value.panels.find((p) => p.id === id)?.display ? 'Off · ' : 'Live · ') + nameOf(id), (s) => toggleLive(s, id)),
        toggleLock: (id) => commit((state.value.panels.find((p) => p.id === id)?.locked ? 'Unlock · ' : 'Lock · ') + nameOf(id), (s) => toggleLock(s, id)),
        edit(id, mutator) {
            error.value = '';
            commit('Edit · ' + nameOf(id), (s) => {
                const p = s.panels.find((x) => x.id === id);
                if (p) mutator(p);
            }, true);
        },
        async duplicate(id) {
            const original = state.value.panels.find((p) => p.id === id);
            // a copy of a grouped panel leaves the group where it is: that needs the positions the view would give the group
            const boxes = original?.group ? await measureBoxes(state.value.panels.filter((p) => p.group?.instanceId === original.group!.instanceId)).catch(() => undefined) : undefined;
            let copy: string | null = null;
            commit('Duplicate · ' + nameOf(id), (s) => (copy = duplicatePanel(s, id, boxes)));
            if (copy) selected.value = copy;
        },
        move: (id, direction) => commit('Move · ' + nameOf(id), (s) => movePanel(s, id, direction)),
        reorder: (id, beforeId) => commit('Reorder · ' + nameOf(id), (s) => movePanelBefore(s, id, beforeId)),
        async remove(id) {
            const panel = state.value.panels.find((p) => p.id === id);
            // panels attached to the one that goes stay where they are
            const boxes = panel && dependentsOf(state.value.panels, panel).length ? await measureBoxes(state.value.panels.filter((p) => p.group?.instanceId === panel.group!.instanceId)).catch(() => undefined) : undefined;
            commit('Remove · ' + nameOf(id), (s) => removePanel(s, id, boxes));
        },
        addGroup(group, ref) {
            let ids: string[] = [];
            commit('Add group', (s) => (ids = addGroup(s, group, ref)));
            selected.value = ids[0] ?? null;
        },
        tickerPlaying,
        phases,
        addPanel: (presetId) => add(defaultPanel(presetId)),
        addFromDesign: (entry: LibraryEntry) => add(panelFromDesign(entry)),
        cueNext: () => commit('Next cue', cueNext),
        hideAll: () => commit('Clear all', hideAll),
        importAll(panels, designs, groups = []) {
            commit('Import', (s) => {
                s.panels.push(...panels);
                s.designs.push(...designs);
                s.groups.push(...groups);
            });
        },
        clearAll() {
            commit('Remove all panels', (s) => {
                s.panels = [];
                s.cue = 0;
            });
        },
    };

    function add(panel: Panel) {
        selected.value = panel.id;
        commit('Add · ' + panel.name, (s) => s.panels.push(panel));
        // bring the new card into view (when the filter shows it)
        nextTick(() => document.querySelector(`.card[data-id="${CSS.escape(panel.id)}"]`)?.scrollIntoView({ block: 'nearest' }));
    }
}
