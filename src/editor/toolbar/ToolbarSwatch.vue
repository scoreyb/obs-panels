<template>
    <input type="color" class="tb-colour" :aria-label="label" :title="label" :value="normalizeHex(value) ?? '#ffffff'" @input="emit('set', ($event.target as HTMLInputElement).value)" />
</template>

<script setup lang="ts">
// A colour swatch of the toolbar.
import { normalizeHex } from '../model/normalizeHex';

defineProps<{ label: string; value: string }>();
const emit = defineEmits<{ set: [colour: string] }>();
</script>
