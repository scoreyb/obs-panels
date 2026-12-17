<template>
    <button type="button" class="tb-btn" :aria-label="label" :title="label" :aria-pressed="pressed" @click="emit('set', !pressed)"><slot /></button>
</template>

<script setup lang="ts">
// A pressed / not pressed button of the toolbar (bold, italic, uppercase). The slot is its face.
defineProps<{ label: string; pressed: boolean }>();
const emit = defineEmits<{ set: [on: boolean] }>();
</script>
