<template>
    <div v-if="templated" class="pctl">
        <input
            :id="id" type="text" class="input" :value="text" autocomplete="off" :spellcheck="false"
            :placeholder="setting.type === 'duration' ? '10m, 90s, 5:00 or {field}m' : 'a number or {field}'" :aria-invalid="invalid" @input="onInput"
        />
        <p class="field-msg" role="status" :hidden="!error">
            <template v-if="error === 'duration'">Not a duration. Try 10m, 90s, 5:00 or {field}m</template>
            <template v-else-if="error === 'number'">Enter a number or {field}</template>
            <template v-else-if="error === 'range'">Between {{ setting.min }} and {{ setting.max }}</template>
        </p>
        <p v-if="setting.help" class="field-help">{{ setting.help }}</p>
    </div>
    <ParamField v-else :param="setting" :value="value as ParamValue" :id="id" @update="emit('update', $event)" />
</template>

<script setup lang="ts">
// The input for one setting of a tool. Number and duration settings are a text box that takes either a value or a template
// such as {minutes}m (kept as text, filled in from the design's fields when the panel runs); the other types are as in the dock.
import { computed, ref, watch } from 'vue';
import ParamField from '../../ui/components/ParamField.vue';
import type { Param } from '../../shared/params/Param';
import type { ParamValue } from '../../shared/params/ParamValue';
import { formatDuration } from '../../shared/params/formatDuration';
import { parseDuration } from '../../shared/params/parseDuration';

const props = defineProps<{ setting: Param; value: unknown; id: string }>();
const emit = defineEmits<{ update: [value: ParamValue] }>();

const templated = computed(() => props.setting.type === 'number' || props.setting.type === 'duration');
const error = ref<'duration' | 'number' | 'range' | null>(null);
const invalid = ref<boolean | undefined>(undefined);

const show = (v: unknown): string => (typeof v === 'string' ? v : props.setting.type === 'duration' ? formatDuration(Number(v)) : String(v));
const text = ref(show(props.value));
watch(() => [props.value, props.setting] as const, ([value]) => {
    if (document.activeElement?.id === props.id) return;
    text.value = show(value);
    error.value = null;
});

function onInput(e: Event) {
    const raw = (e.target as HTMLInputElement).value;
    text.value = raw;
    const fail = (kind: NonNullable<typeof error.value>) => {
        error.value = kind;
        invalid.value = true;
    };
    if (/\{[A-Za-z]/.test(raw)) {
        error.value = null;
        invalid.value = false;
        emit('update', raw.slice(0, 200));
        return;
    }
    const duration = props.setting.type === 'duration';
    const n = duration ? parseDuration(raw) : raw.trim() === '' ? null : Number(raw);
    if (n === null || !Number.isFinite(n)) return fail(duration ? 'duration' : 'number');
    if (n < (props.setting.min ?? -Infinity) || n > (props.setting.max ?? Infinity)) return fail('range');
    error.value = null;
    invalid.value = false;
    emit('update', n);
}
</script>
