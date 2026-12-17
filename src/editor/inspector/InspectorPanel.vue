<template>
    <div class="inspector">
        <div class="tabs" role="tablist" aria-label="Design settings" @keydown="onKey">
            <button
                v-for="id in INSPECTOR_TABS" :id="'tab-' + id" :key="id" ref="buttons" type="button" class="tab" role="tab"
                :aria-controls="'tabpanel-' + id" :data-tab="id" :aria-selected="editor.tab.value === id" :tabindex="editor.tab.value === id ? 0 : -1"
                @click="editor.tab.value = id"
            >
                <template v-if="id === 'style'">Style</template>
                <template v-else-if="id === 'shape'">Shape</template>
                <template v-else-if="id === 'text'">Text</template>
                <template v-else-if="id === 'layout'">Layout</template>
                <template v-else-if="id === 'motion'">Motion</template>
                <template v-else>Fields</template>
            </button>
        </div>
        <div v-for="id in INSPECTOR_TABS" :id="'tabpanel-' + id" :key="id" ref="panels" class="sec-body tabpanel" role="tabpanel" :aria-labelledby="'tab-' + id" :data-tab="id" :hidden="editor.tab.value !== id">
            <StyleTab v-if="id === 'style'" />
            <ShapeTab v-else-if="id === 'shape'" />
            <TextTab v-else-if="id === 'text'" />
            <LayoutTab v-else-if="id === 'layout'" />
            <MotionTab v-else-if="id === 'motion'" />
            <FieldsTab v-else />
        </div>
    </div>
</template>

<script setup lang="ts">
// The inspector: a WAI-ARIA tablist (roving tabindex, arrow keys) over the tabs of controls. The open tab is remembered
// (see useEditorStore); opening one from elsewhere (the rail's layers, the stage toolbar) also focuses its first control.
import { nextTick, ref, watch } from 'vue';
import FieldsTab from '../fields/FieldsTab.vue';
import { INSPECTOR_TABS } from '../INSPECTOR_TABS';
import { useEditor } from '../composables/useEditor';
import LayoutTab from './tabs/LayoutTab.vue';
import MotionTab from './tabs/MotionTab.vue';
import ShapeTab from './tabs/ShapeTab.vue';
import StyleTab from './tabs/StyleTab.vue';
import TextTab from './tabs/TextTab.vue';

const editor = useEditor();
const buttons = ref<HTMLButtonElement[]>([]);
const panels = ref<HTMLElement[]>([]);

function onKey(e: KeyboardEvent) {
    const i = buttons.value.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0) return;
    const n = INSPECTOR_TABS.length;
    const to = { ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    editor.tab.value = INSPECTOR_TABS[to];
    buttons.value[to].focus();
}

watch(editor.tabFocus, async () => {
    await nextTick();
    const panel = panels.value[INSPECTOR_TABS.indexOf(editor.tab.value)];
    panel?.querySelector<HTMLElement>('input:not([hidden]), select, button')?.focus({ preventScroll: true });
});
</script>

<style lang="scss">
.tabs { display: flex; gap: 2px; position: sticky; top: 0; z-index: 2; background: #111318; padding: 4px 0 8px; border-bottom: 1px solid var(--line); margin-bottom: 12px; }
.tab { flex: 1 1 0; min-width: 0; min-height: 36px; padding: 0 2px; background: transparent; border: 0; border-bottom: 2px solid transparent; color: var(--muted); font-size: 12px; font-weight: 500; white-space: nowrap; }
.tab:hover { color: var(--text); }
.tab[aria-selected='true'] { color: var(--amber); border-bottom-color: var(--amber); }
.tabpanel[hidden] { display: none; }
.sec-body { display: flex; flex-direction: column; gap: 8px; }
</style>
