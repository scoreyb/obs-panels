import { nextTick, onBeforeUnmount, ref, shallowRef } from 'vue';
import type { LibraryEntry } from '../../shared/model/LibraryEntry';
import type { Panel } from '../../shared/model/Panel';
import { defaultPanel } from '../../shared/model/defaultPanel';
import { panelFromDesign } from '../../shared/model/panelFromDesign';
import { StateStore } from '../../shared/sync/StateStore';
import type { Dock } from '../Dock';
import type { DockFilter } from '../DockFilter';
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
        onError: (message) => (error.value = message),
    });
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
        duplicate(id) {
            let copy: string | null = null;
            store.update((s) => (copy = duplicatePanel(s, id)));
            if (copy) selected.value = copy;
        },
        move: (id, direction) => store.update((s) => movePanel(s, id, direction)),
        remove: (id) => store.update((s) => removePanel(s, id)),
        addPanel: (presetId) => add(defaultPanel(presetId)),
        addFromDesign: (entry: LibraryEntry) => add(panelFromDesign(entry)),
        cueNext: () => store.update(cueNext),
        hideAll: () => store.update(hideAll),
        importAll(panels, designs) {
            store.update((s) => {
                s.panels.push(...panels);
                s.designs.push(...designs);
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
