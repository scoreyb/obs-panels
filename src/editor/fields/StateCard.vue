<template>
    <div class="field-card">
        <div class="field-head">
            <span class="field-title">State {{ index + 1 }}</span>
            <span class="field-type mono">{{ state.when }}</span>
            <button type="button" class="btn btn-small" aria-label="Move state up" title="Move up" :disabled="index === 0" @click="swap(index - 1)">↑</button>
            <button type="button" class="btn btn-small" aria-label="Move state down" title="Move down" :disabled="index >= total - 1" @click="swap(index + 1)">↓</button>
            <ConfirmButton class="btn-small btn-danger push-right" aria-label="Remove state" @confirm="editor.mutate((d) => { d.states.splice(index, 1); })">
                Remove
                <template #armed>Sure?</template>
            </ConfirmButton>
        </div>
        <div class="ctl">
            <label :for="whenId">When</label>
            <div class="inline">
                <select :id="whenId" class="input" :value="cond?.name" @change="setName">
                    <option v-if="missing" :value="cond?.name">{{ cond?.name }} (not in this design)</option>
                    <option v-for="o in options" :key="o.name" :value="o.name">{{ o.label }}</option>
                </select>
                <select class="input" aria-label="Condition" :value="cond?.not ? 'off' : 'on'" @change="setNot">
                    <option value="on">is on</option>
                    <option value="off">is off</option>
                </select>
            </div>
        </div>
        <p class="note" role="status" :hidden="!missing">
            <template v-if="missing">“{{ cond?.name }}” is not a toggle field or tool value of this design, so this state never applies.</template>
        </p>
        <div class="seg-row" role="group" aria-label="Text this state changes">
            <button v-for="f in STATE_FIELDS" :key="f.key" type="button" class="seg-btn" :aria-pressed="f.key in state" @click="toggleField(f)">{{ f.label }}</button>
        </div>
        <div v-for="f in active" :key="f.key" class="ctl stack">
            <label :for="fieldId + f.key">{{ f.label }}</label>
            <SyncedInput
                :id="fieldId + f.key" :multiline="f.multiline" :rows="3" :aria-label="f.label" :model-value="shown(f)"
                @update:model-value="setField(f, $event)"
            />
        </div>
        <p class="hint" :hidden="!active.length">Leave a box empty to show nothing there. Use {name} for fields and tool values.</p>
        <div class="ctl">
            <span class="label">Hide panel</span>
            <label class="switch" :for="hideId">
                <input :id="hideId" type="checkbox" :checked="state.hide === true" @change="setHide(($event.target as HTMLInputElement).checked)" />
                <span>Hide the whole panel in the view</span>
            </label>
        </div>
    </div>
</template>

<script setup lang="ts">
// One state of the design: its condition, the text it changes (a chip per field) and whether it hides the panel.
import { computed, useId } from 'vue';
import ConfirmButton from '../../ui/components/ConfirmButton.vue';
import SyncedInput from '../../ui/components/SyncedInput.vue';
import { splitLines } from '../../ui/model/splitLines';
import type { DesignState } from '../../shared/states/DesignState';
import { conditionLabel } from '../../shared/states/conditionLabel';
import { conditionText } from '../../shared/states/conditionText';
import { parseCondition } from '../../shared/states/parseCondition';
import { useEditor } from '../composables/useEditor';
import { STATE_FIELDS } from '../model/STATE_FIELDS';
import type { StateFieldChoice } from '../model/StateFieldChoice';
import { conditionOptions } from '../model/conditionOptions';

const props = defineProps<{ state: DesignState; index: number; total: number }>();
const editor = useEditor();
const [whenId, hideId, fieldId] = [useId(), useId(), useId()];

const cond = computed(() => parseCondition(props.state.when));
const options = computed(() => conditionOptions(editor.design.value));
/** the state waits for something the design does not have */
const missing = computed(() => !!cond.value && conditionLabel(editor.design.value, cond.value.name) === null);
const active = computed(() => STATE_FIELDS.filter((f) => f.key in props.state));

const edit = (fn: (s: DesignState) => void) => editor.mutate((d) => fn(d.states[props.index]), { label: 'Edit state', key: 'state:' + props.index });
const swap = (j: number) => editor.mutate((d) => { [d.states[props.index], d.states[j]] = [d.states[j], d.states[props.index]]; });
const setName = (e: Event) => edit((s) => (s.when = conditionText({ name: (e.target as HTMLSelectElement).value, not: !!cond.value?.not })));
const setNot = (e: Event) => edit((s) => (s.when = conditionText({ name: cond.value?.name ?? '', not: (e.target as HTMLSelectElement).value === 'off' })));
const setHide = (on: boolean) => edit((s) => { if (on) s.hide = true; else delete s.hide; });

const shown = (f: StateFieldChoice): string => {
    const v = props.state[f.key];
    return Array.isArray(v) ? v.join('\n') : (v ?? '');
};
const setField = (f: StateFieldChoice, text: string) => edit((s) => { (s as Record<string, unknown>)[f.key] = f.list ? splitLines(text) : text; });
/** turning a field on starts from what the sample text says there; off goes back to the panel's own text */
function toggleField(f: StateFieldChoice) {
    edit((s) => {
        if (f.key in s) delete s[f.key];
        else (s as Record<string, unknown>)[f.key] = structuredClone(editor.content.value[f.key]);
    });
}
</script>
