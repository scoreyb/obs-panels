<template>
    <div class="ctl" :class="{ wide, stack }">
        <span class="label">{{ label }}</span>
        <div class="seg-row" role="group" :aria-label="label">
            <button
                v-for="[v, text] in options" :key="v" type="button" class="seg-btn" :data-v="String(v)"
                :aria-pressed="String(current) === String(v)" @click="choose(v)"
            >{{ text }}</button>
        </div>
    </div>
</template>

<script setup lang="ts">
// A row of buttons, one per option, bound to a path in the design. `pick` replaces the plain "set the path" (for choices with side effects).
import { computed } from 'vue';
import { useEditor } from '../../composables/useEditor';
import { getPath } from '../../model/getPath';

const props = defineProps<{
    label: string;
    path: string;
    options: [string | number, string][];
    /** play the entrance again after a change */
    replay?: boolean;
    wide?: boolean;
    stack?: boolean;
    pick?: (value: string | number) => void;
}>();
const editor = useEditor();
const current = computed(() => getPath(editor.design.value, props.path));

function choose(value: string | number) {
    if (props.pick) props.pick(value);
    else editor.set(props.path, value, { replay: props.replay });
}
</script>
