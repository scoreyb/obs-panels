<template>
    <button type="button" class="btn" :class="{ armed }" @click="press">
        <slot v-if="!armed" />
        <slot v-else name="armed" />
    </button>
</template>

<script setup lang="ts">
// A button that needs two clicks (used for destructive actions; confirm() is unreliable in OBS docks).
// The first click shows the `armed` slot for three seconds; a second click in that time emits `confirm`.
import { onBeforeUnmount, ref } from 'vue';

const emit = defineEmits<{ confirm: [] }>();
const ARMED_MS = 3000;
const armed = ref(false);
let timer: ReturnType<typeof setTimeout> | null = null;

function disarm() {
    if (timer) clearTimeout(timer);
    timer = null;
    armed.value = false;
}

function press() {
    if (armed.value) {
        disarm();
        emit('confirm');
        return;
    }
    armed.value = true;
    timer = setTimeout(disarm, ARMED_MS);
}

onBeforeUnmount(() => timer && clearTimeout(timer));
</script>
