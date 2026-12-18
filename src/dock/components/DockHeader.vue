<template>
    <header class="top">
        <div class="brand">
            <LogoIcon />
            <span class="brand-name">OBS Panels</span>
        </div>
        <UndoButtons />
        <div class="link-pill" role="status" :hidden="!failed">
            <WarnIcon />
            View not responding
        </div>
    </header>
</template>

<script setup lang="ts">
// The brand and the link status: nothing is shown while the view answers, a red pill when it stops.
import UndoButtons from './UndoButtons.vue';
import LogoIcon from './icons/LogoIcon.vue';
import WarnIcon from './icons/WarnIcon.vue';

defineProps<{ failed: boolean }>();
</script>

<style lang="scss">
.top { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 14px 16px; border-bottom: 1px solid var(--line); }
.brand { display: flex; align-items: center; gap: 10px; }
.brand-name { font-family: var(--head); font-weight: 600; font-size: 15px; letter-spacing: 0.01em; }
.link-pill { display: flex; align-items: center; gap: 8px; padding: 5px 10px; border-radius: 999px; background: #3a1414; border: 1px solid #8a2c2c; font-size: 11.5px; color: #ffb4b4; }
</style>
