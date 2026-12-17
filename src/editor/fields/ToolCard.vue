<template>
    <div v-if="mod" class="field-card">
        <div class="field-head">
            <span class="field-title">{{ tool.id }}</span>
            <span class="field-type">{{ mod.label }}</span>
            <button type="button" class="btn btn-small" aria-label="Move tool up" title="Move up" :disabled="index === 0" @click="swap(index - 1)">↑</button>
            <button type="button" class="btn btn-small" aria-label="Move tool down" title="Move down" :disabled="index >= total - 1" @click="swap(index + 1)">↓</button>
            <ConfirmButton class="btn-small btn-danger push-right" aria-label="Remove tool" @confirm="editor.mutate((d) => { d.tools.splice(index, 1); })">
                Remove
                <template #armed>Sure?</template>
            </ConfirmButton>
        </div>
        <div class="ctl">
            <label :for="nameId">Name</label>
            <SyncedInput :id="nameId" class="mono" :maxlength="32" :spellcheck="false" :model-value="tool.id" @change="rename" />
        </div>
        <div v-for="s in mod.settings" :key="s.id" class="ctl top">
            <label :for="idFor(s.id)">{{ s.label }}</label>
            <div class="pctl">
                <SettingField :setting="s" :value="tool[s.id]" :id="idFor(s.id)" @update="editor.mutate((d) => { d.tools[index][s.id] = $event; })" />
                <label class="check">
                    <input type="checkbox" :aria-label="`Set ${s.label} on the dock`" :checked="onDock(s.id)" @change="setOnDock(s.id, ($event.target as HTMLInputElement).checked)" />
                    <span>Set on dock</span>
                </label>
            </div>
        </div>
        <div class="hint">Settings marked “Set on dock” appear under Tools on each panel in the dock. The value here is their default and what the preview uses.</div>
        <div class="hint">Values: {{ toolValueTokens(tool.id, mod).join('  ') }}</div>
    </div>
</template>

<script setup lang="ts">
// One tool of the design (a countdown, a clock...): its name (renaming it rewrites its {tokens}), its settings and the values it publishes.
import { computed, useId } from 'vue';
import ConfirmButton from '../../ui/components/ConfirmButton.vue';
import SyncedInput from '../../ui/components/SyncedInput.vue';
import { PARAM_ID } from '../../shared/params/PARAM_ID';
import type { ToolConfig } from '../../tools/ToolConfig';
import { getTool } from '../../tools/getTool';
import { useEditor } from '../composables/useEditor';
import { renameTokenInStates } from '../model/renameTokenInStates';
import { renameTokenInContent } from '../model/renameTokenInContent';
import { toFieldId } from '../model/toFieldId';
import { toolValueTokens } from '../model/toolValueTokens';
import SettingField from './SettingField.vue';

const props = defineProps<{ tool: ToolConfig; index: number; total: number }>();
const editor = useEditor();
const nameId = useId();
const mod = computed(() => getTool(props.tool.kind));
/** one id per setting, so each label points at its input */
const base = useId();
const idFor = (setting: string) => `${base}-${setting}`;

const onDock = (id: string) => Array.isArray(props.tool.panelSettings) && props.tool.panelSettings.includes(id);
function setOnDock(id: string, on: boolean) {
    editor.mutate((d) => {
        const kept = ((d.tools[props.index].panelSettings as string[] | undefined) ?? []).filter((x) => x !== id);
        d.tools[props.index].panelSettings = on ? [...kept, id] : kept;
    });
}
const swap = (j: number) => editor.mutate((d) => { [d.tools[props.index], d.tools[j]] = [d.tools[j], d.tools[props.index]]; });

function rename(e: Event) {
    const input = e.target as HTMLInputElement;
    const next = toFieldId(input.value);
    const old = props.tool.id;
    if (next === old) {
        input.value = old;
        return;
    }
    const taken = editor.design.value.params.some((q) => q.id === next) || editor.design.value.tools.some((q) => q.id === next);
    if (!PARAM_ID.test(next) || taken) {
        editor.fail(next ? { kind: 'id-taken', id: next, what: 'tool' } : { kind: 'id-invalid', what: 'tool' });
        input.value = old;
        return;
    }
    editor.mutate((d) => { d.tools[props.index].id = next; renameTokenInStates(d, old, next); });
    editor.mutateContent((c) => renameTokenInContent(c, old, next));
}
</script>
