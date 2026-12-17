<template>
    <div class="entries">
        <div v-for="(row, i) in rows" :key="row.id" class="entry" :data-entry="row.id">
            <button type="button" class="entry-switch" role="switch" :aria-checked="row.enabled" :aria-label="'On air: ' + (row.text || 'entry ' + (i + 1))" @click="toggle(row)"></button>
            <input class="input entry-text" type="text" :value="row.text" :aria-label="'Entry ' + (i + 1)" placeholder="Headline, {placeholders} work" @input="typed(row, $event)" />
            <span class="entry-buttons">
                <button type="button" class="btn btn-small" aria-label="Move up" title="Move up" :disabled="i === 0" @click="move(i, -1)">↑</button>
                <button type="button" class="btn btn-small" aria-label="Move down" title="Move down" :disabled="i === rows.length - 1" @click="move(i, 1)">↓</button>
                <button type="button" class="btn btn-small btn-danger" aria-label="Delete entry" title="Delete entry" @click="remove(i)">✕</button>
            </span>
            <span v-if="statuses" class="entry-status" :data-status="statuses.get(row.id) ?? 'off'" role="status">
                <template v-if="statuses.get(row.id) === 'on-air'">On air</template>
                <template v-else-if="statuses.get(row.id) === 'queued'">Queued · next loop</template>
                <template v-else-if="statuses.get(row.id) === 'leaving'">Leaving · next loop</template>
                <template v-else>Off</template>
            </span>
        </div>
        <button type="button" class="btn btn-small entry-add" @click="add">+ Add entry</button>
    </div>
</template>

<script setup lang="ts">
// The entries of a ticker: a row each with a text box, an on/off switch, move and delete buttons, and (in the dock) what the view
// says about it: On air, Queued · next loop, Leaving or Off. Typing is sent on after a short pause (so saving does not get in the
// way of typing); the other changes are sent at once. A new entry starts off, so a story can be written first and switched on later.
import { onBeforeUnmount, ref, watch } from 'vue';
import type { TickerEntry } from '../../shared/ticker/TickerEntry';
import type { TickerStatus } from '../../shared/ticker/TickerStatus';
import { newTickerEntry } from '../../shared/ticker/newTickerEntry';

const TYPING_DELAY_MS = 300;
/** a plain copy (entries are reactive in here, which structuredClone refuses) */
const clone = (entries: TickerEntry[]): TickerEntry[] => JSON.parse(JSON.stringify(entries));

const props = defineProps<{ entries: TickerEntry[]; statuses?: Map<string, TickerStatus> }>();
const emit = defineEmits<{ change: [entries: TickerEntry[]] }>();

const rows = ref<TickerEntry[]>(clone(props.entries));
let timer: ReturnType<typeof setTimeout> | null = null;

// follow outside changes, but not while a typed change is still waiting to be sent
watch(() => props.entries, (entries) => {
    if (timer === null) rows.value = clone(entries);
});

function send() {
    if (timer !== null) clearTimeout(timer);
    timer = null;
    emit('change', clone(rows.value));
}
function typed(row: TickerEntry, e: Event) {
    row.text = (e.target as HTMLInputElement).value;
    if (timer !== null) clearTimeout(timer);
    timer = setTimeout(send, TYPING_DELAY_MS);
}
function toggle(row: TickerEntry) {
    row.enabled = !row.enabled;
    send();
}
function add() {
    rows.value.push(newTickerEntry());
    send();
}
function remove(i: number) {
    rows.value.splice(i, 1);
    send();
}
function move(i: number, d: -1 | 1) {
    const j = i + d;
    if (j < 0 || j >= rows.value.length) return;
    [rows.value[i], rows.value[j]] = [rows.value[j], rows.value[i]];
    send();
}
onBeforeUnmount(() => {
    if (timer !== null) send();
});
</script>

<style lang="scss">
.entries { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.entry { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 6px 8px; align-items: center; }
.entry-switch { position: relative; width: 38px; height: 22px; border-radius: 11px; border: 1px solid var(--line-2); background: var(--input); padding: 0; min-height: 0; }
.entry-switch::after { content: ''; position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 50%; background: #7d8494; transition: transform 0.15s; }
.entry-switch[aria-checked='true'] { background: #1f3d2c; border-color: #2e7d4f; }
.entry-switch[aria-checked='true']::after { transform: translateX(16px); background: #4ade80; }
.entry-buttons { grid-column: 2; display: flex; gap: 4px; }
.entry-status { grid-column: 2; font-size: 11px; color: var(--muted); }
.entry-status[data-status='on-air'] { color: #4ade80; }
.entry-status[data-status='queued'], .entry-status[data-status='leaving'] { color: var(--amber); }
.entry-add { align-self: flex-start; }
</style>
