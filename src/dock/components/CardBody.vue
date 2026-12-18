<template>
    <div class="card-body">
        <FieldRow label="Name" :for-id="uid('name')">
            <SyncedInput :id="uid('name')" :model-value="panel.name" @update:model-value="set((p) => (p.name = $event.trim() || p.name))" />
        </FieldRow>
        <LookPicker :panel="panel" :library="dock.state.value.designs" @changed="nextTick(latch)" />
        <p class="fit-note" role="status" :hidden="!cutOff">
            <AlertIcon />
            <span>Text doesn't fit this design. Part of the text is cut off. Shorten the text or change the design's “If text doesn't fit” setting.</span>
        </p>

        <template v-if="kind === 'ticker'">
            <FieldRow label="Tag" :for-id="uid('label')">
                <SyncedInput :id="uid('label')" placeholder="LIVE" :model-value="c.label" @update:model-value="set((p) => (p.content.label = $event))" />
            </FieldRow>
            <FieldRow label="Entries">
                <TickerEntries :entries="tickerEntries" :statuses="statuses" @change="set((p) => withTickerEntries(p.content, $event))" />
            </FieldRow>
        </template>
        <template v-else-if="kind === 'badge'">
            <FieldRow label="Ring text" :for-id="uid('label')">
                <SyncedInput :id="uid('label')" placeholder="SPONSORED BY" :model-value="c.label" @update:model-value="set((p) => (p.content.label = $event))" />
            </FieldRow>
            <FieldRow label="Centre text" :for-id="uid('title')">
                <SyncedInput :id="uid('title')" placeholder="Shown when there is no logo" :model-value="c.title" @update:model-value="set((p) => (p.content.title = $event))" />
            </FieldRow>
            <ImageField :id="uid('logo')" label="Logo" :value="c.logo" @update="set((p) => (p.content.logo = $event))" @error="dock.error.value = $event" />
        </template>
        <template v-else>
            <FieldRow label="Title" :for-id="uid('title')">
                <SyncedInput :id="uid('title')" :model-value="c.title" @update:model-value="set((p) => (p.content.title = $event))" />
            </FieldRow>
            <FieldRow label="Subtitle" :for-id="uid('subtitle')">
                <SyncedInput :id="uid('subtitle')" :model-value="c.subtitle" @update:model-value="set((p) => (p.content.subtitle = $event))" />
            </FieldRow>
            <FieldRow v-if="has.lines" label="Lines" :for-id="uid('body')">
                <SyncedInput :id="uid('body')" multiline :rows="4" placeholder="Paragraph or several lines" :model-value="c.body" @update:model-value="set((p) => (p.content.body = $event))" />
            </FieldRow>
            <FieldRow v-if="has.bullets" label="Bullets" :for-id="uid('items')">
                <SyncedInput :id="uid('items')" multiline :rows="3" placeholder="One bullet per line" :model-value="c.items.join('\n')" @update:model-value="set((p) => (p.content.items = splitLines($event)))" />
            </FieldRow>
            <ImageField v-if="has.logo" :id="uid('logo')" label="Logo" :value="c.logo" @update="set((p) => (p.content.logo = $event))" @error="dock.error.value = $event" />
            <ImageField v-if="has.image" :id="uid('image')" label="Image" :value="c.image" @update="set((p) => (p.content.image = $event))" @error="dock.error.value = $event" />
        </template>

        <template v-if="d.params.length">
            <h3 class="sub-head">Settings</h3>
            <FieldRow v-for="prm in d.params" :key="prm.id" :label="prm.label" :for-id="uid('param-' + prm.id)">
                <ParamField :param="prm" :value="values[prm.id]" :id="uid('param-' + prm.id)" @update="setParam(prm.id, $event)" />
            </FieldRow>
        </template>

        <template v-if="inputs.length">
            <h3 class="sub-head">Tools</h3>
            <FieldRow v-for="i in inputs" :key="i.toolId + '.' + i.setting.id" :label="i.tool + ' · ' + i.setting.label" :for-id="uid('tool-' + i.toolId + '-' + i.setting.id)">
                <ParamField :param="i.setting" :value="i.value" :id="uid('tool-' + i.toolId + '-' + i.setting.id)" @update="setToolSetting(i.toolId, i.setting.id, $event)" />
            </FieldRow>
        </template>

        <template v-if="counters.length">
            <h3 class="sub-head">Counters</h3>
            <CounterField v-for="t in counters" :key="t.id" :panel="panel" :tool="t" @act="count(t, $event)" />
        </template>

        <AutoHideField :auto-hide="panel.autoHide" @update="set((p) => (p.autoHide = $event))" />

        <div class="actions">
            <a class="btn btn-amber btn-small" :href="editorLink(dock.state.value, panel)">Edit design</a>
            <button type="button" class="btn btn-small" @click="dock.duplicate(panel.id)">Duplicate</button>
            <button type="button" class="btn btn-small" aria-label="Move up" title="Move up" :disabled="index <= 0" @click="dock.move(panel.id, -1)">↑</button>
            <button type="button" class="btn btn-small" aria-label="Move down" title="Move down" :disabled="index >= total - 1" @click="dock.move(panel.id, 1)">↓</button>
            <ConfirmButton class="btn-small btn-danger push-right" aria-label="Delete panel" @confirm="dock.remove(panel.id)">
                Delete
                <template #armed>Sure?</template>
            </ConfirmButton>
        </div>
    </div>
</template>

<script setup lang="ts">
// The expanded part of a card: the panel's text fields (which ones depend on the look), the settings its design
// declares, the tool settings it leaves to the dock, counter buttons, auto-hide and the card actions.
import { computed, nextTick, reactive, watch } from 'vue';
import type { Panel } from '../../shared/model/Panel';
import { paramValues } from '../../shared/params/paramValues';
import { templateLookup } from '../../shared/params/templateLookup';
import type { ParamValue } from '../../shared/params/ParamValue';
import type { ToolConfig } from '../../tools/ToolConfig';
import { getTool } from '../../tools/getTool';
import { resolveToolConfig } from '../../tools/resolveToolConfig';
import { withPanelSettings } from '../../tools/withPanelSettings';
import { tickerEntriesOf } from '../../shared/ticker/tickerEntriesOf';
import { withTickerEntries } from '../../shared/ticker/withTickerEntries';
import { tickerStatuses } from '../model/tickerStatuses';
import { editorLink } from '../model/editorLink';
import TickerEntries from '../../ui/components/TickerEntries.vue';
import { toolInputs } from '../model/toolInputs';
import { useDock } from '../composables/useDock';
import { splitLines } from '../../ui/model/splitLines';
import AutoHideField from './AutoHideField.vue';
import ConfirmButton from '../../ui/components/ConfirmButton.vue';
import CounterField from './CounterField.vue';
import FieldRow from './FieldRow.vue';
import ImageField from './ImageField.vue';
import LookPicker from './LookPicker.vue';
import ParamField from '../../ui/components/ParamField.vue';
import SyncedInput from '../../ui/components/SyncedInput.vue';
import AlertIcon from './icons/AlertIcon.vue';

const props = defineProps<{
    panel: Panel;
    /** position in the rundown, and the number of panels */
    index: number;
    total: number;
    /** the text is cut off in this design */
    cutOff: boolean;
}>();
const dock = useDock();

const d = computed(() => props.panel.design);
const c = computed(() => props.panel.content);
const kind = computed(() => d.value.layout.kind);
const values = computed(() => paramValues(d.value, props.panel));
const tickerEntries = computed(() => tickerEntriesOf(props.panel.content));
const statuses = computed(() => tickerStatuses(props.panel, dock.tickerPlaying.value.get(props.panel.id)));
const inputs = computed(() => toolInputs(props.panel));
const counters = computed(() => d.value.tools.filter((t) => t.kind === 'counter'));
const uid = (name: string) => `${props.panel.id}-${name}`;
const set = (mutator: (p: Panel) => void) => dock.edit(props.panel.id, mutator);
const setToolSetting = (toolId: string, id: string, value: ParamValue) =>
    set((p) => (p.content.toolSettings = { ...(p.content.toolSettings || {}), [toolId]: { ...((p.content.toolSettings || {})[toolId] || {}), [id]: value } }));
const setParam = (id: string, value: ParamValue) => set((p) => (p.content.params = { ...(p.content.params || {}), [id]: value }));

// Optional fields (lines, bullets, logo, image) are offered when the panel already uses them or has a custom design. Decided when the
// card opens and again when the look or the design's settings change, not while typing, so a field does not vanish when emptied.
const has = reactive({ lines: false, bullets: false, logo: false, image: false });
function latch() {
    const custom = d.value.presetId === null;
    has.lines = !!(c.value.body || custom || d.value.presetId === 'glass');
    has.bullets = !!(c.value.items.length || custom);
    has.logo = !!(c.value.logo || custom);
    has.image = !!(c.value.image || custom);
}
latch();
watch(() => JSON.stringify([d.value.params, d.value.tools]), latch);

function count(tool: ToolConfig, action: string) {
    const mod = getTool('counter');
    if (!mod?.act) return;
    set((p) => {
        const cfg = resolveToolConfig(mod, withPanelSettings(tool, p.content), templateLookup(p.design, p));
        const state = (p.toolState || {})[tool.id] || {};
        p.toolState = { ...(p.toolState || {}), [tool.id]: mod.act!(action, cfg, state) };
    });
}
</script>

<style lang="scss">
.card-body { border-top: 1px solid #2a2e38; padding: 12px 12px 12px 14px; display: flex; flex-direction: column; gap: 12px; }
.fit-note { display: flex; align-items: flex-start; gap: 8px; margin: 0; padding: 8px 10px; border: 1px solid #7f1d1d; background: #2a1215; color: #fecaca; border-radius: 8px; font-size: 12px; line-height: 1.4; }
.fit-note svg { flex: none; margin-top: 1px; }
</style>
