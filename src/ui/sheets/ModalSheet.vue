<template>
    <dialog ref="dlg" class="sheet" :aria-label="title" @click="onClick" @close="emit('close')">
        <div class="sheet-head">
            <h2>{{ title }}</h2>
            <button type="button" class="btn btn-quiet" :aria-label="'Close ' + title" @click="close">Close</button>
        </div>
        <div class="sheet-body">
            <slot />
        </div>
    </dialog>
</template>

<script setup lang="ts">
// A modal sheet built on <dialog>: focus handling and Escape come from the platform; a click on the backdrop closes it.
// `close` is emitted whenever it closes, whichever way; the owner then stops rendering it.
import { onMounted, ref } from 'vue';

defineProps<{ title: string }>();
const emit = defineEmits<{ close: [] }>();
const dlg = ref<HTMLDialogElement | null>(null);

const close = () => dlg.value?.close();
const onClick = (e: MouseEvent) => {
    if (e.target === dlg.value) close();
};

onMounted(() => dlg.value!.showModal());
defineExpose({ close });
</script>

<style lang="scss">
.sheet { width: min(480px, calc(100vw - 24px)); max-height: calc(100vh - 24px); padding: 0; border: 1px solid var(--line-2); border-radius: 12px; background: var(--bg); color: var(--text); }
.sheet::backdrop { background: rgba(0, 0, 0, 0.6); }
.sheet-head { display: flex; align-items: center; justify-content: space-between; padding: 12px 16px; border-bottom: 1px solid var(--line); position: sticky; top: 0; background: var(--bg); z-index: 1; }
.sheet-head h2 { margin: 0; font-family: var(--head); font-size: 15px; font-weight: 600; }
.sheet-body { padding: 14px 16px 16px; display: flex; flex-direction: column; gap: 10px; }
</style>
