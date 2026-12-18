<template>
    <h3 class="sub-head">States</h3>
    <p class="hint">A state changes what the panel says while a condition holds, for instance when a countdown is done. The first state that holds wins; a state changes only the text it sets, and an empty box shows nothing.</p>
    <p class="hint" :hidden="options.length > 0">States wait for a toggle field or a tool's on/off value (such as a countdown being done). Add one of those first.</p>
    <div class="field-list">
        <StateCard v-for="(s, i) in design.states" :key="i" :state="s" :index="i" :total="design.states.length" />
    </div>
    <div class="inline">
        <button type="button" class="btn btn-small btn-amber" :disabled="design.states.length >= MAX_STATES || !options.length" @click="addState">Add state</button>
    </div>
    <div class="ctl" :hidden="!design.states.length">
        <label :for="previewId">Preview state</label>
        <select :id="previewId" class="input" :value="previewValue" @change="onPreview">
            <option value="auto">The one that holds now</option>
            <option value="none">None: the panel's own text</option>
            <option v-for="(s, i) in design.states" :key="i" :value="String(i)">State {{ i + 1 }}: {{ s.when }}</option>
        </select>
    </div>
</template>

<script setup lang="ts">
// The States section of the Fields tab: what the panel says while a condition holds, and a way to preview each state on the stage.
import { computed, useId, watch } from 'vue';
import { MAX_STATES } from '../../shared/states/MAX_STATES';
import { useEditor } from '../composables/useEditor';
import { conditionOptions } from '../model/conditionOptions';
import StateCard from './StateCard.vue';

const editor = useEditor();
const design = editor.design;
const previewId = useId();
const options = computed(() => conditionOptions(design.value));

const previewValue = computed(() => (editor.previewState.value === null ? 'auto' : editor.previewState.value < 0 ? 'none' : String(editor.previewState.value)));
function onPreview(e: Event) {
    const v = (e.target as HTMLSelectElement).value;
    editor.previewState.value = v === 'auto' ? null : v === 'none' ? -1 : Number(v);
}
// a state that is gone cannot be previewed
watch(() => design.value.states.length, (n) => {
    if (editor.previewState.value !== null && editor.previewState.value >= n) editor.previewState.value = n ? n - 1 : null;
});

function addState() {
    const first = options.value[0];
    if (first) editor.mutate((d) => { d.states.push({ when: first.name }); }, { label: 'Add state' });
}
</script>
