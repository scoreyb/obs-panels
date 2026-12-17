<template>
    <header class="ehead">
        <a class="back" href="config.html"><span aria-hidden="true">‹ </span>Dock</a>
        <div class="title-block">
            <label class="mono-label" for="design-name"><template v-if="editor.groupMode">GROUP</template><template v-else>DESIGN</template></label>
            <input id="design-name" class="name-input" type="text" :value="editor.name.value" :aria-label="editor.groupMode ? 'Group name' : 'Design name'" @input="editor.rename(($event.target as HTMLInputElement).value)" />
        </div>
        <span class="status" role="status">
            <template v-if="editor.status.value === 'new'">New design</template>
            <template v-else-if="editor.status.value === 'editing'">Editing a panel · changes reach the view when you save</template>
            <template v-else-if="editor.status.value === 'unsaved'">Unsaved changes</template>
            <template v-else-if="editor.status.value === 'live-unsaved'">Live updating · unsaved</template>
            <template v-else-if="editor.status.value === 'saved-panel'">Saved · synced to view</template>
            <template v-else-if="editor.status.value === 'saved-design'">Saved to your designs</template>
            <template v-else-if="editor.status.value === 'saved-group'">Saved group “{{ editor.savedName.value }}” · updated {{ editor.savedCount.value }} <template v-if="editor.savedCount.value === 1">panel</template><template v-else>panels</template></template>
            <template v-else-if="editor.status.value === 'saved-updated'">Saved · updated {{ editor.savedCount.value }} <template v-if="editor.savedCount.value === 1">panel</template><template v-else>panels</template></template>
            <template v-else>Saved “{{ editor.savedName.value }}” to your designs</template>
        </span>
        <div class="head-actions">
            <button type="button" class="btn btn-small" @click="editor.replay()">▶ Preview in</button>
            <button type="button" class="btn btn-small" @click="editor.previewOut()">Preview out</button>
            <button type="button" class="btn btn-small" @click="emit('export')">Export .obspanel</button>
            <button v-if="!editor.groupMode" type="button" class="btn btn-small" @click="emit('save-as')">Save as preset</button>
            <button v-if="isCustom && !editor.groupMode" type="button" class="btn btn-small" @click="emit('duplicate')">Duplicate design</button>
            <button type="button" class="btn btn-small btn-amber" @click="editor.save()">Save design</button>
        </div>
    </header>
</template>

<script setup lang="ts">
// The editor's header: back to the dock, the design's name, what happened last, and the actions on the draft.
import { computed } from 'vue';
import { useEditor } from '../composables/useEditor';

const editor = useEditor();
const emit = defineEmits<{ export: []; 'save-as': []; duplicate: [] }>();
/** the draft started from a saved design, which can be copied */
const isCustom = computed(() => editor.origin.value?.kind === 'custom' && editor.library.value.some((e) => e.id === editor.origin.value?.id));
</script>

<style lang="scss">
.ehead { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 16px; padding: 10px 20px; border-bottom: 1px solid var(--line); background: #111318; position: sticky; top: 0; z-index: 10; }
.back { color: var(--muted); text-decoration: none; padding: 8px 4px; min-height: 36px; display: inline-flex; align-items: center; gap: 6px; }
.back:hover { color: var(--text); }
.title-block { display: flex; flex-direction: column; border-left: 1px solid #2a2e38; padding-left: 16px; }
.name-input { background: transparent; border: 1px solid transparent; border-radius: 6px; color: var(--text); font-family: var(--head); font-weight: 600; font-size: 16px; padding: 2px 6px; margin-left: -6px; min-width: 160px; }
.name-input:hover, .name-input:focus { border-color: var(--input-line); background: var(--input); }
.status { font-size: 11.5px; color: var(--muted); }
.head-actions { margin-left: auto; display: flex; flex-wrap: wrap; gap: 8px; }

@media (max-width: 1099px) {
    .head-actions { margin-left: 0; }
    .ehead { position: static; }
}
</style>
