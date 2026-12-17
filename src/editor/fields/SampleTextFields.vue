<template>
    <SampleTextField ref="title" field="title" label="Title" @focus="target = 'title'" />
    <SampleTextField ref="subtitle" field="subtitle" label="Subtitle" @focus="target = 'subtitle'" />
    <SampleTextField ref="body" field="body" label="Lines" multiline @focus="target = 'body'" />
    <div v-if="editor.design.value.layout.kind === 'ticker'" class="ctl stack">
        <span class="label">Ticker entries</span>
        <TickerEntries :entries="tickerEntriesOf(editor.content.value)" @change="editor.mutateContent((c) => withTickerEntries(c, $event))" />
    </div>
    <div class="seg-row ph-chips" role="group" aria-label="Insert a field into the text" :hidden="!holders.length">
        <button
            v-for="p in holders" :key="p.insert" type="button" class="seg-btn mono" :title="p.label"
            @mousedown.prevent @click="insert(p.insert)"
        >{{ '{' + p.insert + '}' }}</button>
    </div>
</template>

<script setup lang="ts">
// The sample text boxes and, under them, a chip per field and tool value that inserts its {token} into the box that had focus last.
import { computed, ref } from 'vue';
import { placeholderList } from '../../tools/placeholderList';
import { tickerEntriesOf } from '../../shared/ticker/tickerEntriesOf';
import { withTickerEntries } from '../../shared/ticker/withTickerEntries';
import TickerEntries from '../../ui/components/TickerEntries.vue';
import { useEditor } from '../composables/useEditor';
import SampleTextField from './SampleTextField.vue';

type Target = 'title' | 'subtitle' | 'body';
const editor = useEditor();
const title = ref<InstanceType<typeof SampleTextField> | null>(null);
const subtitle = ref<InstanceType<typeof SampleTextField> | null>(null);
const body = ref<InstanceType<typeof SampleTextField> | null>(null);
const target = ref<Target>('title');

const holders = computed(() => placeholderList(editor.design.value));

function insert(text: string) {
    ({ title, subtitle, body })[target.value].value?.insert(text);
}
</script>
