<template>
    <div class="container" :style="{ transform: `scale(${scale})` }">
        <PanelRender v-for="(panel, index) in panels" :key="panel.id" :panel="panel" :z-index="index + 1" :animate="animate" />
    </div>
    <div v-if="logLines.length" class="log">
        <div v-for="(line, i) in logLines" :key="i">{{ line }}</div>
    </div>
</template>

<script setup lang="ts">
// The browser source: shows the live panels of the shared state in a 1920x1080 frame scaled to the window,
// takes them off again after their auto-hide time, and answers the dock's commands.
import { nextTick, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue';
import type { AppState } from '../../shared/model/AppState';
import { StateStore } from '../../shared/sync/StateStore';
import { fitStage } from '../fitStage';
import PanelRender from './PanelRender.vue';

// panels are designed in a 1920x1080 frame; scale it to whatever size the browser source has
const scale = ref(fitStage(window.innerWidth, window.innerHeight));
const onResize = () => (scale.value = fitStage(window.innerWidth, window.innerHeight));
window.addEventListener('resize', onResize);
onBeforeUnmount(() => window.removeEventListener('resize', onResize));

const panels = shallowRef<AppState['panels']>([]);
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
