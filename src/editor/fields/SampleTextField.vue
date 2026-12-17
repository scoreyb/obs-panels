<template>
    <div class="ctl stack">
        <label :for="id">{{ label }}</label>
        <SyncedInput
            :id="id" ref="input" :multiline="multiline" :rows="3" :aria-label="label" :model-value="value"
            @update:model-value="editor.mutateContent((c) => (c[field] = $event))" @focus="emit('focus')"
        />
        <p class="note" role="status" :hidden="!unknown.length">
            <template v-if="unknown.length">Unknown field {{ unknown.map((n) => '{' + n + '}').join(', ') }}: it shows nothing.</template>
        </p>
    </div>
</template>

<script setup lang="ts">
// One line of the sample text (title, subtitle or lines), with a warning for {tokens} the design has no field or tool value for.
import { computed, ref, useId } from 'vue';
import SyncedInput from '../../ui/components/SyncedInput.vue';
import { unknownTokens } from '../../shared/template/unknownTokens';
import { placeholderNames } from '../../tools/placeholderNames';
import { useEditor } from '../composables/useEditor';

const props = defineProps<{ field: 'title' | 'subtitle' | 'body'; label: string; multiline?: boolean }>();
const emit = defineEmits<{ focus: [] }>();
const editor = useEditor();
const id = useId();
const input = ref<InstanceType<typeof SyncedInput> | null>(null);

const value = computed(() => editor.content.value[props.field]);
const unknown = computed(() => unknownTokens(value.value, placeholderNames(editor.design.value)));

/** put `{text}` into the box, over the selection (or at its end), as if it had been typed */
function insert(text: string) {
    const el = input.value!.$el as HTMLInputElement | HTMLTextAreaElement;
    const a = el.selectionStart ?? el.value.length;
    const b = el.selectionEnd ?? el.value.length;
    el.setRangeText(`{${text}}`, a, b, 'end');
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.focus();
}
defineExpose({ insert });
</script>
