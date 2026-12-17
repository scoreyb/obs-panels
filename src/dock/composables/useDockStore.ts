import { nextTick, onBeforeUnmount, ref, shallowRef } from 'vue';
import type { LibraryEntry } from '../../shared/model/LibraryEntry';
import type { Panel } from '../../shared/model/Panel';
import { defaultPanel } from '../../shared/model/defaultPanel';
import { panelFromDesign } from '../../shared/model/panelFromDesign';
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
import { removePanel } from '../mutations/removePanel';
import { toggleLive } from '../mutations/toggleLive';

const READOUT_MS = 500;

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
        onError: (message) => (error.value = message),
    });
    const tickerPlaying = shallowRef(new Map<string, { id: string; text: string }[]>());
    const state = shallowRef(store.state);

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
        toggleLive: (id) => store.update((s) => toggleLive(s, id)),
        edit(id, mutator) {
            error.value = '';
            store.update((s) => {
                const p = s.panels.find((x) => x.id === id);
                if (p) mutator(p);
            });
        },
        async duplicate(id) {
            const original = state.value.panels.find((p) => p.id === id);
            // a copy of a grouped panel leaves the group where it is: that needs the positions the view would give the group
            const boxes = original?.group ? await measureBoxes(state.value.panels.filter((p) => p.group?.instanceId === original.group!.instanceId)).catch(() => undefined) : undefined;
            let copy: string | null = null;
            store.update((s) => (copy = duplicatePanel(s, id, boxes)));
            if (copy) selected.value = copy;
        },
        move: (id, direction) => store.update((s) => movePanel(s, id, direction)),
        async remove(id) {
            const panel = state.value.panels.find((p) => p.id === id);
            // panels attached to the one that goes stay where they are
            const boxes = panel && dependentsOf(state.value.panels, panel).length ? await measureBoxes(state.value.panels.filter((p) => p.group?.instanceId === panel.group!.instanceId)).catch(() => undefined) : undefined;
            store.update((s) => removePanel(s, id, boxes));
        },
        addGroup(group, ref) {
            let ids: string[] = [];
            store.update((s) => (ids = addGroup(s, group, ref)));
            selected.value = ids[0] ?? null;
        },
        tickerPlaying,
        addPanel: (presetId) => add(defaultPanel(presetId)),
        addFromDesign: (entry: LibraryEntry) => add(panelFromDesign(entry)),
        cueNext: () => store.update(cueNext),
        hideAll: () => store.update(hideAll),
        importAll(panels, designs, groups = []) {
            store.update((s) => {
                s.panels.push(...panels);
                s.designs.push(...designs);
                s.groups.push(...groups);
            });
        },
        clearAll() {
            store.update((s) => {
                s.panels = [];
                s.cue = 0;
            });
        },
    };

    function add(panel: Panel) {
        selected.value = panel.id;
        store.update((s) => s.panels.push(panel));
        // bring the new card into view (when the filter shows it)
        nextTick(() => document.querySelector(`.card[data-id="${CSS.escape(panel.id)}"]`)?.scrollIntoView({ block: 'nearest' }));
    }
}
