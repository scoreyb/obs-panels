<template>
    <div class="stage-tools">
        <span>1920 × 1080 output</span>
        <span>·</span>
        <span>Safe area guide</span>
        <label class="switch" for="snap-toggle" title="Snap to screen edges, centre and safe area while dragging (Shift = free)">
            <input id="snap-toggle" v-model="editor.snapOn.value" type="checkbox" />
            <span>Snap</span>
        </label>
        <label class="switch" for="stress-toggle" title="Preview with long text to see how the design copes. Never saved.">
            <input id="stress-toggle" v-model="editor.stress.value" type="checkbox" />
            <span>Stress test</span>
        </label>
        <label class="switch live-switch" for="live-update" :title="editor.panelId ? 'Push every change to the panel straight away' : 'Only available when editing a panel'">
            <input id="live-update" type="checkbox" :checked="editor.live.value" :disabled="!editor.panelId" @change="editor.setLive(($event.target as HTMLInputElement).checked)" />
            <span>Live update</span>
        </label>
        <div class="segmented">
            <button type="button" class="seg" :aria-pressed="editor.mode.value === 'scene'" @click="editor.mode.value = 'scene'">Scene preview</button>
            <button type="button" class="seg" :aria-pressed="editor.mode.value === 'checker'" @click="editor.mode.value = 'checker'">Checkerboard</button>
        </div>
    </div>
</template>

<script setup lang="ts">
// The row above the stage: snapping, the stress test, live update to the panel being edited, and what is behind the panel.
import { useEditor } from '../composables/useEditor';

const editor = useEditor();
</script>

<style lang="scss">
.stage-tools { display: flex; flex-wrap: wrap; gap: 8px 10px; align-items: center; font-size: 12px; color: var(--muted); }
.stage-tools .segmented { margin-left: auto; }
.live-switch { margin-left: 8px; }
.segmented { display: flex; gap: 4px; background: #181b21; border: 1px solid #262a33; border-radius: 8px; padding: 3px; }
.seg { min-height: 30px; border: 0; background: transparent; color: var(--muted); border-radius: 6px; padding: 4px 12px; font-size: 11.5px; }
.seg[aria-pressed='true'] { background: #2a2f3a; color: var(--text); }
</style>
