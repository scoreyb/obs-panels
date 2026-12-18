<template>
    <div class="field-card">
        <div class="field-head">
            <span class="field-title">{{ '{' + param.id + '}' }}</span>
            <span class="field-type">{{ PARAM_TYPE_LABELS[param.type] }}</span>
            <button type="button" class="btn btn-small" aria-label="Move field up" title="Move up" :disabled="index === 0" @click="swap(index - 1)">↑</button>
            <button type="button" class="btn btn-small" aria-label="Move field down" title="Move down" :disabled="index >= total - 1" @click="swap(index + 1)">↓</button>
            <ConfirmButton class="btn-small btn-danger push-right" aria-label="Remove field" @confirm="remove">
                Remove
                <template #armed>Sure?</template>
            </ConfirmButton>
        </div>
        <div class="ctl">
            <label :for="labelId">Label</label>
            <SyncedInput :id="labelId" :maxlength="60" :model-value="param.label" @update:model-value="edit((p) => (p.label = $event))" />
        </div>
        <div class="ctl">
            <label :for="nameId">Name</label>
            <SyncedInput :id="nameId" class="mono" :maxlength="32" :spellcheck="false" :model-value="param.id" @change="rename" />
        </div>
        <div class="ctl">
            <label :for="typeId">Type</label>
            <select :id="typeId" class="input" :value="param.type" @change="retype">
                <option v-for="t in PARAM_TYPES" :key="t" :value="t">{{ PARAM_TYPE_LABELS[t] }}</option>
            </select>
        </div>
        <template v-if="param.type === 'number'">
            <div class="ctl">
                <label :for="minId">Minimum</label>
                <SyncedInput :id="minId" type="number" step="any" :model-value="String(param.min)" @update:model-value="editNumber('min', $event)" />
            </div>
            <div class="ctl">
                <label :for="maxId">Maximum</label>
                <SyncedInput :id="maxId" type="number" step="any" :model-value="String(param.max)" @update:model-value="editNumber('max', $event)" />
            </div>
            <div class="ctl">
                <label :for="stepId">Step</label>
                <SyncedInput :id="stepId" type="number" step="any" :model-value="String(param.step)" @update:model-value="editNumber('step', $event)" />
            </div>
            <div class="ctl">
                <label :for="unitId">Unit</label>
                <SyncedInput :id="unitId" :maxlength="12" placeholder="e.g. min" :model-value="param.unit ?? ''" @update:model-value="edit((p) => (p.unit = $event))" />
            </div>
        </template>
        <div v-else-if="param.type === 'choice'" class="ctl stack">
            <label :for="optionsId">Options, one per line: value | label</label>
            <SyncedInput :id="optionsId" multiline :rows="3" class="mono" :spellcheck="false" aria-label="Options" :model-value="optionLines(param.options ?? [])" @update:model-value="editOptions" />
        </div>
        <p v-else-if="param.type === 'duration'" class="hint">Durations are typed as 10m, 90s, 1h30m or 5:00 and kept as seconds.</p>
        <div class="ctl top">
            <label :for="defaultId">Default</label>
            <ParamField :param="param" :value="param.default" :id="defaultId" @update="edit((p) => (p.default = $event))" />
        </div>
        <div class="ctl top">
            <label :for="sampleId">Sample value</label>
            <ParamField :param="param" :value="sample" :id="sampleId" @update="editor.mutateContent((c) => (c.params[param.id] = $event))" />
        </div>
    </div>
</template>

<script setup lang="ts">
// One field the design declares: label, name (renaming it rewrites its {tokens} in the sample text), type and the type's own
// settings, its default and the sample value the preview uses.
import { computed, useId } from 'vue';
import ParamField from '../../ui/components/ParamField.vue';
import SyncedInput from '../../ui/components/SyncedInput.vue';
import ConfirmButton from '../../ui/components/ConfirmButton.vue';
import { PARAM_ID } from '../../shared/params/PARAM_ID';
import { PARAM_TYPES } from '../../shared/params/PARAM_TYPES';
import { PARAM_TYPE_LABELS } from '../../shared/params/PARAM_TYPE_LABELS';
import type { Param } from '../../shared/params/Param';
import type { ParamType } from '../../shared/params/ParamType';
import { newParam } from '../../shared/params/newParam';
import { paramValues } from '../../shared/params/paramValues';
import { useEditor } from '../composables/useEditor';
import { optionLines } from '../model/optionLines';
import { parseOptions } from '../model/parseOptions';
import { renameTokenInStates } from '../model/renameTokenInStates';
import { renameTokenInContent } from '../model/renameTokenInContent';
import { toFieldId } from '../model/toFieldId';

const props = defineProps<{ param: Param; index: number; total: number }>();
const editor = useEditor();
const [labelId, nameId, typeId, minId, maxId, stepId, unitId, optionsId, defaultId, sampleId] = Array.from({ length: 10 }, () => useId());

const sample = computed(() => paramValues(editor.design.value, { content: editor.content.value })[props.param.id]);
const edit = (fn: (p: Param) => void) => editor.mutate((d) => fn(d.params[props.index]), { label: 'Edit field', key: 'field:' + props.index });
const swap = (j: number) => editor.mutate((d) => { [d.params[props.index], d.params[j]] = [d.params[j], d.params[props.index]]; });

function editNumber(key: 'min' | 'max' | 'step', text: string) {
    if (text !== '' && Number.isFinite(Number(text))) edit((p) => (p[key] = Number(text)));
}

function editOptions(text: string) {
    const options = parseOptions(text);
    if (options.length) edit((p) => (p.options = options));
}

function rename(e: Event) {
    const input = e.target as HTMLInputElement;
    const next = toFieldId(input.value);
    const old = props.param.id;
    if (next === old) {
        input.value = old;
        return;
    }
    const taken = editor.design.value.params.some((q) => q.id === next) || editor.design.value.tools.some((q) => q.id === next);
    if (!PARAM_ID.test(next) || taken) {
        editor.fail(next ? { kind: 'id-taken', id: next, what: 'field' } : { kind: 'id-invalid', what: 'field' });
        input.value = old;
        return;
    }
    const value = editor.content.value.params[old];
    editor.mutate((d) => { d.params[props.index].id = next; renameTokenInStates(d, old, next); });
    editor.mutateContent((c) => {
        if (value !== undefined) c.params[next] = value;
        renameTokenInContent(c, old, next);
    });
}

function retype(e: Event) {
    const p = props.param;
    editor.mutate((d) => { d.params[props.index] = newParam((e.target as HTMLSelectElement).value as ParamType, p.id, p.label) ?? p; });
    editor.mutateContent((c) => { delete c.params[p.id]; });
}

function remove() {
    const id = props.param.id;
    editor.mutate((d) => { d.params.splice(props.index, 1); }, { label: 'Remove field' });
    editor.mutateContent((c) => { delete c.params[id]; });
}
</script>
