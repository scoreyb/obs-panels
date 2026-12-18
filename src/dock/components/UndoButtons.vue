<template>
    <div class="undo-buttons" role="group" aria-label="Undo and redo">
        <button type="button" class="undo-btn" aria-label="Undo" :disabled="!dock.history.value.undo" :title="dock.history.value.undo ? 'Undo: ' + dock.history.value.undo : 'Nothing to undo'" @click="dock.undo()">
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3L2.5 6.5 6 10M3 6.5h6.5a4 4 0 0 1 0 8H7" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" /></svg>
        </button>
        <button type="button" class="undo-btn" aria-label="Redo" :disabled="!dock.history.value.redo" :title="dock.history.value.redo ? 'Redo: ' + dock.history.value.redo : 'Nothing to redo'" @click="dock.redo()">
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3l3.5 3.5L10 10M13 6.5H6.5a4 4 0 0 0 0 8H9" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" /></svg>
        </button>
    </div>
</template>

<script setup lang="ts">
// Undo and Redo for the dock's own actions; the tooltip says what would be undone or redone.
import { useDock } from '../composables/useDock';

const dock = useDock();
</script>

<style lang="scss">
.undo-buttons { display: flex; gap: 4px; margin-left: auto; }
.undo-btn { width: 32px; height: 32px; min-height: 0; padding: 0; border-radius: 8px; display: inline-flex; align-items: center; justify-content: center; background: var(--input); border: 1px solid var(--line-2); color: var(--text); }
.undo-btn:disabled { opacity: 0.35; cursor: default; }
</style>
