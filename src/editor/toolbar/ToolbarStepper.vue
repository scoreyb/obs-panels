<template>
    <span class="tb-group">
        <button
            type="button" class="tb-btn" :aria-label="'Decrease ' + label" @pointerdown="start($event, -1)" @pointerup="stop" @pointerleave="stop"
            @pointercancel="stop" @blur="stop" @click="onClick($event, -1)"
        >−</button>
        <input
            ref="input" type="number" class="tb-num" :min="min" :max="max" :step="step" :aria-label="label + (unit ? ` (${unit})` : '')" inputmode="numeric"
            :value="value" @input="onInput" @change="onChange" @keydown.enter="($event.target as HTMLInputElement).blur()" @focus="($event.target as HTMLInputElement).select()"
        />
        <span v-if="unit" class="tb-unit" aria-hidden="true">{{ unit }}</span>
        <button
            type="button" class="tb-btn" :aria-label="'Increase ' + label" @pointerdown="start($event, 1)" @pointerup="stop" @pointerleave="stop"
            @pointercancel="stop" @blur="stop" @click="onClick($event, 1)"
        >+</button>
    </span>
</template>

<script setup lang="ts">
// A number control of the toolbar: a typeable field between - and + buttons. Holding a button repeats, speeding up the
// longer it is held. `step` is the size of one press. Emits only whole numbers inside min..max.
import { nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { committedValue } from '../model/committedValue';
import { steppedValue } from '../model/steppedValue';
import { typedValue } from '../model/typedValue';

const REPEAT_DELAY_MS = 400;
const REPEAT_MS = 60;

const props = withDefaults(defineProps<{ label: string; value: number; min: number; max: number; unit?: string; step?: number }>(), { unit: '', step: 1 });
const emit = defineEmits<{ set: [value: number] }>();
const input = ref<HTMLInputElement | null>(null);

/** the value as last emitted or received, so a held button keeps counting before the new prop arrives */
let current = props.value;
watch(() => props.value, (v) => (current = v));

let timer: ReturnType<typeof setTimeout> | null = null;
let repeats = 0;

function press(direction: -1 | 1) {
    repeats++;
    current = steppedValue(current, direction, props.step, repeats, props.min, props.max);
    emit('set', current);
}
function stop() {
    if (timer) clearTimeout(timer);
    timer = null;
}
function start(e: PointerEvent, direction: -1 | 1) {
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    repeats = 0;
    press(direction);
    const loop = () => {
        press(direction);
        timer = setTimeout(loop, REPEAT_MS);
    };
    timer = setTimeout(loop, REPEAT_DELAY_MS);
}
/** keyboard activation (Enter / Space) arrives as a click with detail 0 */
function onClick(e: MouseEvent, direction: -1 | 1) {
    if (e.detail !== 0) return;
    current = steppedValue(current, direction, props.step, 0, props.min, props.max);
    emit('set', current);
}

function onInput(e: Event) {
    const v = typedValue((e.target as HTMLInputElement).value, props.min, props.max);
    if (v !== null) {
        current = v;
        emit('set', v);
    }
}
async function onChange(e: Event) {
    const v = committedValue((e.target as HTMLInputElement).value, current, props.min, props.max);
    current = v;
    emit('set', v);
    await nextTick();
    if (input.value) input.value.value = String(props.value);
}

onBeforeUnmount(stop);
</script>
