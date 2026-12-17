<template>
    <FieldRow :label="tool.id">
        <div class="inline">
            <button
                v-for="[action, label] in actions" :key="action" type="button" class="btn btn-small"
                :aria-label="`${label} ${tool.id}`" @click="emit('act', action)"
            >{{ label }}</button>
            <output class="count" aria-live="polite">{{ count }}</output>
        </div>
    </FieldRow>
</template>

<script setup lang="ts">
// The buttons of one counter tool (minus, plus, reset) and its current count. The count is kept on the panel.
import { computed } from 'vue';
import type { Panel } from '../../shared/model/Panel';
import { formatValue } from '../../shared/template/formatValue';
import type { ToolConfig } from '../../tools/ToolConfig';
import { createToolset } from '../../tools/createToolset';
import { getTool } from '../../tools/getTool';
import FieldRow from './FieldRow.vue';

const props = defineProps<{ panel: Panel; tool: ToolConfig }>();
const emit = defineEmits<{ act: [action: string] }>();

const actions = getTool('counter')?.actions ?? [];
const count = computed(() => formatValue(createToolset(props.panel.design, props.panel, {}).values()[props.tool.id + '.count']));
</script>

<style lang="scss">
.count { font-family: var(--mono); font-size: 14px; min-width: 3ch; font-variant-numeric: tabular-nums; }
</style>
