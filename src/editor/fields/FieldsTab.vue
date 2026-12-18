<template>
    <div class="fields-tab">
        <h3 class="sub-head">Sample text</h3>
        <p class="hint">What the preview shows. Each panel keeps its own text. Use {name} to put a field in the text, {{ '{{' }} for a literal brace.</p>
        <SampleTextFields />
        <h3 class="sub-head">Fields</h3>
        <p class="hint" :hidden="design.params.length > 0">No fields yet. Fields are settings the person using this design fills in on the dock, such as a time, a name or a choice. Use them in the text as {name}.</p>
        <div class="field-list">
            <FieldCard v-for="(p, i) in design.params" :key="p.id + ':' + p.type" :param="p" :index="i" :total="design.params.length" />
        </div>
        <div class="inline">
            <select v-model="newType" class="input" aria-label="Type of the new field">
                <option v-for="t in PARAM_TYPES" :key="t" :value="t">{{ PARAM_TYPE_LABELS[t] }}</option>
            </select>
            <button type="button" class="btn btn-small btn-amber" :disabled="design.params.length >= MAX_PARAMS" @click="addField">Add field</button>
        </div>
        <h3 class="sub-head">Tools</h3>
        <p class="hint" :hidden="design.tools.length > 0">Tools add live values to the text: a countdown, a clock, a rotating list, a counter. Use their values as {name.value}.</p>
        <div class="field-list">
            <ToolCard v-for="(t, i) in design.tools" :key="t.id + ':' + t.kind" :tool="t" :index="i" :total="design.tools.length" />
        </div>
        <div class="inline">
            <select v-model="newKind" class="input" aria-label="Kind of the new tool">
                <option v-for="t in TOOLS" :key="t.kind" :value="t.kind">{{ t.label }}</option>
            </select>
            <button type="button" class="btn btn-small btn-amber" :disabled="design.tools.length >= MAX_TOOLS" @click="addTool">Add tool</button>
        </div>
        <StatesSection />
    </div>
</template>

<script setup lang="ts">
// The Fields tab: the sample text, the settings this design declares (design.params) its tools (design.tools) and its states (design.states).
// Definitions live in the design; the sample values live in the draft's content.
import { ref } from 'vue';
import { MAX_PARAMS } from '../../shared/params/MAX_PARAMS';
import { PARAM_TYPES } from '../../shared/params/PARAM_TYPES';
import { PARAM_TYPE_LABELS } from '../../shared/params/PARAM_TYPE_LABELS';
import type { ParamType } from '../../shared/params/ParamType';
import { newParam } from '../../shared/params/newParam';
import { MAX_TOOLS } from '../../tools/MAX_TOOLS';
import { TOOLS } from '../../tools/TOOLS';
import { defaultPanelSettings } from '../../tools/defaultPanelSettings';
import { getTool } from '../../tools/getTool';
import { normalizeTool } from '../../tools/normalizeTool';
import { useEditor } from '../composables/useEditor';
import FieldCard from './FieldCard.vue';
import SampleTextFields from './SampleTextFields.vue';
import StatesSection from './StatesSection.vue';
import ToolCard from './ToolCard.vue';

const editor = useEditor();
const design = editor.design;
const newType = ref<ParamType>(PARAM_TYPES[0]);
const newKind = ref(TOOLS[0].kind);

const taken = (id: string) => design.value.params.some((q) => q.id === id) || design.value.tools.some((q) => q.id === id);

function addField() {
    let n = 1;
    while (taken('field' + n)) n++;
    const param = newParam(newType.value, 'field' + n, 'Field ' + n);
    if (param) editor.mutate((d) => { d.params.push(param); }, { label: 'Add field' });
}

function addTool() {
    const kind = newKind.value;
    let n = 1;
    let id = kind;
    while (taken(id)) id = kind + ++n;
    const tool = normalizeTool({ id, kind, panelSettings: defaultPanelSettings(getTool(kind)!) });
    if (tool) editor.mutate((d) => { d.tools.push(tool); }, { label: 'Add tool' });
}
</script>
