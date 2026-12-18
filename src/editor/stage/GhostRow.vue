<template>
    <div v-if="!editor.groupMode && editor.ghosts.value.length" class="ghost-row" role="group" aria-label="Ghosts">
        <template v-if="editor.ghosts.value.length">
            <span class="ghost-label">Ghosts</span>
            <button
                v-for="g in editor.ghosts.value" :key="g.key" type="button" class="seg ghost-toggle" :aria-pressed="editor.ghostOn.value.includes(g.key)"
                :title="'Show ' + g.name + ' dimmed on the stage and snap to it'" @click="editor.toggleGhost(g.key)"
            >{{ g.name }}</button>
        </template>
    </div>
</template>

<script setup lang="ts">
// The row above the stage: a toggle for each other panel of the group, or other dock panel, to show dimmed on the stage. Panels shown are snapped to; dropping against one attaches to it.
import { useEditor } from '../composables/useEditor';

const editor = useEditor();
</script>

<style lang="scss">
.ghost-row { display: flex; flex-wrap: wrap; gap: 6px 8px; align-items: center; font-size: 12px; color: var(--muted); }
.ghost-label { font-family: var(--mono); font-size: 10.5px; letter-spacing: 0.08em; text-transform: uppercase; }
.ghost-row .seg { border: 1px solid #262a33; background: #181b21; }
.ghost-row .seg[aria-pressed='true'] { border-color: var(--amber); }
</style>
