<template>
    <div class="field">
        <label v-if="forId" :for="forId">{{ label }}</label>
        <span v-else class="label">{{ label }}</span>
        <slot />
    </div>
</template>

<script setup lang="ts">
// A label and its control in the card body's two-column grid. Without `forId` the label is plain text (a group of buttons).
defineProps<{ label: string; forId?: string }>();
</script>
