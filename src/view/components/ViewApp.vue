<template>
    <div ref="container" class="container" :style="frameStyle">
        <PanelRender
            v-for="(panel, index) in panels" :key="panel.id" :ref="(el) => setRender(panel.id, el)" :panel="panel" :z-index="index + 1"
            :place="attachPlace(panel, layout.placements.value)" :keep-layout="!!panel.group" @built="layout.refresh()" @ticker="onTicker(panel.id, $event)" @hidden="onHidden(panel.id, $event)"
        />
    </div>
    <div v-if="logLines.length" class="log">
        <div v-for="(line, i) in logLines" :key="i">{{ line }}</div>
    </div>
</template>

<script setup lang="ts">
// The browser source: shows the live panels of the shared state in a 1920x1080 frame scaled to the window, takes them off again
// after their auto-hide time, and answers the dock's commands. Every change goes through the one Director, which orders what
// viewers see (exits, then layout, then entrances); this component only says what is wanted and carries the director's orders out.
import { computed, nextTick, watch, onBeforeUnmount, onMounted, provide, ref, shallowRef } from 'vue';
import type { AppState } from '../../shared/model/AppState';
import type { Panel } from '../../shared/model/Panel';
import { StateStore } from '../../shared/sync/StateStore';
import { FrameWidthKey } from '../FrameWidthKey';
import { fitStage } from '../fitStage';
import { attachPlace } from '../attachPlace';
import type { PhaseReport } from '../../shared/sync/PhaseReport';
import { AutoHide } from '../AutoHide';
import { Director } from '../director/Director';
import type { WantedPanel } from '../director/WantedPanel';
import { prefersReducedMotion } from '../prefersReducedMotion';
import { useAttachLayout } from '../composables/useAttachLayout';
import PanelRender from './PanelRender.vue';

// Panels are designed in 1920x1080 units. The frame is scaled so that 1920x1080 fits the browser source, then
// stretched in design units to fill it, so anchors follow the real edges whatever the size or aspect ratio.
const viewport = ref({ width: window.innerWidth, height: window.innerHeight });
const frameStyle = computed(() => {
    const { width, height } = viewport.value;
    const scale = fitStage(width, height) || 1;
    return { width: width / scale + 'px', height: height / scale + 'px', transform: `scale(${scale})` };
});
provide(FrameWidthKey, computed(() => viewport.value.width / (fitStage(viewport.value.width, viewport.value.height) || 1)));
const onResize = () => (viewport.value = { width: window.innerWidth, height: window.innerHeight });
window.addEventListener('resize', onResize);
onBeforeUnmount(() => window.removeEventListener('resize', onResize));

const panels = shallowRef<AppState['panels']>([]);
const container = ref<HTMLElement | null>(null);
const renders = new Map<string, InstanceType<typeof PanelRender>>();
function setRender(id: string, el: unknown) {
    if (el) renders.set(id, el as InstanceType<typeof PanelRender>);
    else renders.delete(id);
}
/** the group members that are laid out as nothing right now, as the director has them (it trails the state while a transition plays) */
const collapsed = shallowRef<ReadonlyMap<string, boolean>>(new Map());
/** panels that a state with `hide` is holding off screen (reported by each PanelRender) */
const hiddenBy = new Map<string, boolean>();
let ready = false;
let lastReport = '';
let report: PhaseReport = { phases: {}, waiting: [] };

const director = new Director({
    panel: (id) => renders.get(id)?.handle(),
    setCollapsed(next) {
        collapsed.value = next;
    },
    async relayout() {
        const before = layout.placements.value;
        await nextTick();
        layout.now();
        return layout.placements.value !== before;
    },
    wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    now: () => performance.now(),
    reduced: prefersReducedMotion,
    report(next) {
        report = next;
        autoHider.update(panels.value, next.phases);
        const key = JSON.stringify(next);
        if (key === lastReport) return;
        lastReport = key;
        store.publishPhases(next);
    },
});

/** what the shared state asks for: on air when `display` is on and no state hides the panel */
function wantedNow(): Map<string, WantedPanel> {
    return new Map(panels.value.map((p) => [p.id, { on: p.display && !hiddenBy.get(p.id), group: p.group?.instanceId ?? null, slot: p.group?.slot ?? null, locked: !!p.locked }]));
}
/** a batch of changes (a revision, a state starting or stopping to hide a panel, an auto-hide) goes to the director once the panels are rendered */
async function sync() {
    await nextTick();
    void director.set(wantedNow());
}
function onHidden(id: string, hidden: boolean) {
    if (hiddenBy.get(id) === hidden) return;
    hiddenBy.set(id, hidden);
    if (ready) void sync();
}
const layout = useAttachLayout(
    () =>
        panels.value
            .filter((p) => p.group)
            .map((p) => ({
                id: p.id,
                group: p.group!.instanceId,
                key: p.group!.memberId,
                attach: p.design.layout.attach ?? null,
                offset: { x: p.design.layout.offsetX, y: p.design.layout.offsetY },
                collapsed: collapsed.value.get(p.id) ?? !p.display,
                anchor: p.design.layout.anchor,
                slot: () => renders.get(p.id)?.slot ?? null,
            })),
    () => container.value,
);
watch(panels, () => nextTick(layout.refresh));
/** the entries each ticker has on its track, told to the dock (and told again when it asks) */
const playing = new Map<string, { id: string; text: string }[]>();
function onTicker(id: string, entries: { id: string; text: string }[]) {
    playing.set(id, entries);
    store.publishTicker(id, entries);
}
const logLines = ref<string[]>([]);
let debug = false;

function log(...args: unknown[]) {
    if (!debug) return;
    logLines.value = [...logLines.value, args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a))).join(' ')];
}

/** auto-hide counts from when a panel's entrance has finished */
const autoHider = new AutoHide((id) =>
    store.update((s) => {
        const p = s.panels.find((x) => x.id === id);
        if (p) p.display = false;
    }),
);

function apply(state: AppState) {
    panels.value = state.panels;
    autoHider.update(state.panels, report.phases);
    // the first state is shown as it is, so a reload does not replay every entrance
    if (ready) void sync();
    else {
        director.reset(wantedNow());
        layout.refresh();
    }
}

const store = new StateStore('view', {
    onState(state, origin) {
        log(origin, 'state rev', state.rev);
        apply(state);
    },
    onPing() {
        for (const [id, entries] of playing) store.publishTicker(id, entries);
        store.publishPhases(report);
    },
    onCommand(name) {
        log('command', name);
        if (name === 'reload') window.location.reload();
        else if (name === 'debug') {
            debug = !debug;
            if (!debug) logLines.value = [];
        }
    },
    onError(message) {
        console.warn(message);
    },
});
panels.value = store.state.panels;

onMounted(() => {
    store.start();
    ready = true;
});
onBeforeUnmount(() => autoHider.dispose());
</script>

<style lang="scss">
@use 'tokens' as *;

html, body {
    margin: 0;
    padding: 0;
    background: transparent;
    overflow: hidden;
    color: white;
    font-family: $system-font;
}

// the 1920x1080 frame that all panels are designed in; ViewApp scales it to the browser source
.container {
    position: absolute;
    left: 0;
    top: 0;
    width: $frame-width;
    height: $frame-height;
    overflow: hidden;
    transform-origin: 0 0;
}

.log {
    position: fixed;
    left: 0;
    bottom: 0;
    max-height: 40%;
    overflow: auto;
    font: 11px monospace;
    background: rgba(0, 0, 0, 0.7);
    z-index: $log-z-index;
}
</style>
