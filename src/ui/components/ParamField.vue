<template>
    <div class="pctl">
        <div v-if="param.type === 'number'" class="inline">
            <input
                :id="id" ref="el" type="number" class="input" :min="param.min" :max="param.max" :step="param.step"
                :value="text" :aria-invalid="ariaInvalid" @input="onNumber"
            />
            <span v-if="param.unit" class="unit">{{ param.unit }}</span>
        </div>
        <input
            v-else-if="param.type === 'duration'" :id="id" ref="el" type="text" class="input" :value="text"
            placeholder="10m, 90s, 1h30m or 5:00" autocomplete="off" :spellcheck="false" :aria-invalid="ariaInvalid"
            @input="onDuration" @change="tidyDuration"
        />
        <select v-else-if="param.type === 'choice'" :id="id" ref="el" class="input" @change="onChoice">
            <option v-for="o in param.options ?? []" :key="o.value" :value="o.value" :selected="o.value === value">{{ o.label }}</option>
        </select>
        <label v-else-if="param.type === 'toggle'" class="check" :for="id">
            <input :id="id" ref="el" type="checkbox" :checked="value === true" @change="emit('update', ($event.target as HTMLInputElement).checked)" />
            <span>On</span>
        </label>
        <textarea
            v-else-if="param.type === 'list'" :id="id" ref="el" class="input" rows="3" :value="text" placeholder="One per line"
            @input="onList"
        />
        <div v-else-if="param.type === 'colour'" class="inline">
            <input :id="id" ref="el" type="color" class="colour" :value="hexOf(String(value))" @input="onColour" />
            <span class="mono-val">{{ value }}</span>
        </div>
        <input v-else :id="id" ref="el" type="text" class="input" :value="text" maxlength="500" @input="onText" />
        <p class="field-msg" role="status" :hidden="!error">
            <template v-if="error === 'invalid' && param.type === 'duration'">Not a duration. Try 10m, 90s, 1h30m or 5:00</template>
            <template v-else-if="error === 'invalid'">Enter a number</template>
            <template v-else-if="error === 'range' && param.type === 'duration'">Between {{ formatDuration(param.min ?? 0) }} and {{ formatDuration(param.max ?? 0) }}</template>
            <template v-else-if="error === 'range'">Between {{ param.min }} and {{ param.max }}</template>
        </p>
        <p v-if="param.help" class="field-help">{{ param.help }}</p>
    </div>
</template>

<script setup lang="ts">
// One input per design setting type, for the Settings section of an expanded card. It emits `update` only with values
// that are valid for the setting (so a half-typed number or a bad duration never reaches the panel) and shows a
// message otherwise. Follows outside changes unless it has focus.
import { computed, ref, watch } from 'vue';
import type { Param } from '../../shared/params/Param';
import type { ParamValue } from '../../shared/params/ParamValue';
import { formatDuration } from '../../shared/params/formatDuration';
import { parseDuration } from '../../shared/params/parseDuration';
import { checkDuration } from '../fields/checkDuration';
import { checkNumber } from '../fields/checkNumber';
import { hexOf } from '../model/hexOf';
import { splitLines } from '../model/splitLines';

const props = defineProps<{ param: Param; value: ParamValue; id: string }>();
const emit = defineEmits<{ update: [value: ParamValue] }>();

const el = ref<HTMLElement | null>(null);
const error = ref<'invalid' | 'range' | null>(null);
/** null until the first edit, like a field nobody has touched */
const invalid = ref<boolean | null>(null);
const ariaInvalid = computed(() => (invalid.value === null ? undefined : invalid.value));

/** what the box shows */
function shown(value: ParamValue): string {
    if (props.param.type === 'duration') return formatDuration(Number(value));
    if (props.param.type === 'list') return (value as string[]).join('\n');
    return String(value);
}
const text = ref(shown(props.value));

watch(() => [props.value, props.param] as const, ([value]) => {
    if (document.activeElement === el.value) return;
    text.value = shown(value);
    error.value = null;
});

const raw = (e: Event) => (e.target as HTMLInputElement).value;

function settle(check: ReturnType<typeof checkNumber>, typed: string) {
    text.value = typed;
    error.value = check.ok ? null : check.error;
    invalid.value = !check.ok;
    if (check.ok) emit('update', check.value as number);
}

const onNumber = (e: Event) => settle(checkNumber(raw(e), props.param), raw(e));
const onDuration = (e: Event) => settle(checkDuration(raw(e), props.param), raw(e));
/** once the box is left, a valid duration is shown in its short form (90 -> 1m30s) */
function tidyDuration(e: Event) {
    const input = e.target as HTMLInputElement;
    const d = parseDuration(input.value);
    if (d !== null && d >= (props.param.min ?? -Infinity) && d <= (props.param.max ?? Infinity)) text.value = input.value = formatDuration(d);
}
const onChoice = (e: Event) => emit('update', raw(e));
const onColour = (e: Event) => emit('update', raw(e));
const onText = (e: Event) => {
    text.value = raw(e);
    emit('update', raw(e));
};
const onList = (e: Event) => {
    text.value = raw(e);
    emit('update', splitLines(raw(e)));
};
</script>

<style lang="scss">
// design settings: the input of each type, with its message and help text
.pctl { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.pctl .unit { color: var(--muted); font-size: 12px; flex: none; }
.pctl .inline .input[type='number'] { flex: 0 1 120px; }
.pctl .check { display: inline-flex; align-items: center; gap: 8px; min-height: 36px; color: #c5c9d3; }
.pctl .colour { width: 44px; height: 36px; padding: 2px; background: var(--input); border: 1px solid var(--input-line); border-radius: 6px; }
.field-msg { margin: 0; font-size: 11.5px; color: #ff9b9b; }
.field-help { margin: 0; font-size: 11px; color: var(--muted); }
.pctl [aria-invalid='true'] { border-color: var(--live-line); }
</style>
