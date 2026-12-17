<template>
    <div ref="container" class="container" :style="frameStyle">
        <PanelRender
            v-for="(panel, index) in panels" :key="panel.id" :ref="(el) => setRender(panel.id, el)" :panel="panel" :z-index="index + 1" :animate="animate"
            :place="attachPlace(panel, layout.placements.value)" :keep-layout="!!panel.group" @built="layout.refresh()" @ticker="onTicker(panel.id, $event)"
        />
    </div>
    <div v-if="logLines.length" class="log">
        <div v-for="(line, i) in logLines" :key="i">{{ line }}</div>
    </div>
</template>

<script setup lang="ts">
// The browser source: shows the live panels of the shared state in a 1920x1080 frame scaled to the window,
// takes them off again after their auto-hide time, and answers the dock's commands.
import { computed, nextTick, watch, onBeforeUnmount, onMounted, provide, ref, shallowRef } from 'vue';
import type { AppState } from '../../shared/model/AppState';
import { StateStore } from '../../shared/sync/StateStore';
import { FrameWidthKey } from '../FrameWidthKey';
import { fitStage } from '../fitStage';
import { attachPlace } from '../attachPlace';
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
/** the panels of groups are laid out against each other from their rendered boxes (see useAttachLayout) */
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
                collapsed: !p.display,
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
/** false for the very first state, so a reload does not replay every entrance */
const animate = ref(false);
const logLines = ref<string[]>([]);
let debug = false;

function log(...args: unknown[]) {
    if (!debug) return;
    logLines.value = [...logLines.value, args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a))).join(' ')];
}

/** auto-hide: a timer per panel that is on air */
const entries = new Map<string, { shown: boolean; timer: ReturnType<typeof setTimeout> | null }>();

function autoHide(id: string) {
    const entry = entries.get(id);
    if (entry) entry.timer = null;
    store.update((s) => {
        const p = s.panels.find((x) => x.id === id);
        if (p) p.display = false;
    });
}

function apply(state: AppState) {
    const live = new Set(state.panels.map((p) => p.id));
    for (const [id, entry] of entries) {
        if (live.has(id)) continue;
        if (entry.timer) clearTimeout(entry.timer);
        entries.delete(id);
    }
    for (const panel of state.panels) {
        let entry = entries.get(panel.id);
        if (!entry) {
            entry = { shown: false, timer: null };
            entries.set(panel.id, entry);
        }
        if (panel.display && !entry.shown) {
            entry.shown = true;
            if (panel.autoHide > 0) entry.timer = setTimeout(() => autoHide(panel.id), panel.autoHide * 1000);
        } else if (!panel.display && entry.shown) {
            entry.shown = false;
            if (entry.timer) clearTimeout(entry.timer);
            entry.timer = null;
        }
    }
    panels.value = state.panels;
}

const store = new StateStore('view', {
    onState(state, origin) {
        log(origin, 'state rev', state.rev);
        apply(state);
    },
    onPing() {
        for (const [id, entries] of playing) store.publishTicker(id, entries);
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

onMounted(async () => {
    store.start();
    layout.refresh();
    await nextTick();
    animate.value = true;
});
onBeforeUnmount(() => entries.forEach((e) => e.timer && clearTimeout(e.timer)));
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
