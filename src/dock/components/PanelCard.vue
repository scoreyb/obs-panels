<template>
    <div class="card" :class="{ selected, live: panel.display }" :data-id="panel.id">
        <div class="card-row">
            <span class="drag" title="Drag to reorder" @pointerdown="emit('drag', $event)">
                <span class="num">{{ String(index + 1).padStart(2, '0') }}</span>
                <span class="grip" aria-hidden="true">⋮⋮</span>
            </span>
            <div class="thumb-wrap">
                <PanelThumb :panel="panel" @fit="fit = $event" />
                <span v-if="panel.locked && panel.display" class="lock-badge" role="img" aria-label="Locked and live" title="Locked: Next cue and Clear all skip this panel"><LockIcon /></span>
                <span class="fit-warn" role="img" aria-label="Text doesn't fit this design" title="Text doesn't fit this design" :hidden="!cutOff"><AlertIcon /></span>
            </div>
            <button type="button" class="card-main" :aria-expanded="selected" @click="dock.toggleSelected(panel.id)">
                <span class="name">{{ panel.name }}</span>
                <span class="meta">
                    <span class="meta-text">{{ metaParts(panel).join(' · ') }}</span>
                    <template v-if="holder && !panel.display">
                        <span aria-hidden="true">·</span>
                        <span class="phase-note">Slot held by locked {{ holder.name }}</span>
                    </template>
                    <PhaseReadout :panel="panel" :now="dock.now.value" />
                </span>
                <span v-if="labels" class="group-line">
                    <span class="group-chip">{{ labels.group }}</span>
                    <span v-if="labels.slot" class="slot-chip" title="Members with this slot replace each other">slot: {{ labels.slot }}</span>
                    <span
                        v-if="labels.attachedTo" class="attach-note" role="link" tabindex="0" title="Edit the gap and position in the editor"
                        @click.stop.prevent="editAttach" @keydown.enter.stop.prevent="editAttach"
                    >↑ attached to {{ labels.attachedTo }}</span>
                </span>
                <ToolReadout :panel="panel" :now="dock.now.value" />
                <StateReadout :panel="panel" :now="dock.now.value" />
            </button>
<button
                type="button" class="lock" :class="{ on: panel.locked }" :aria-pressed="!!panel.locked" :aria-label="`Lock: ${panel.name}`"
                title="Locked: Next cue and Clear all skip this panel" @click="dock.toggleLock(panel.id)"
            ><LockIcon /></button>
            <button
                type="button" class="tally" :aria-pressed="panel.display" :aria-disabled="held" :aria-label="`On air: ${panel.name}`"
                :title="held ? `Slot held by locked ${holder!.name}` : undefined" @click="goLive"
            >
                <template v-if="panel.display">LIVE</template><template v-else>OFF</template>
            </button>
        </div>
        <div v-if="selected" class="card-body-host">
            <CardBody :panel="panel" :index="index" :total="total" :cut-off="cutOff" />
        </div>
    </div>
</template>

<script setup lang="ts">
// One rundown card: number, thumbnail (with the text-does-not-fit badge), name, meta line, tool and state readouts and the
// LIVE / OFF tally; expanding it shows the card body.
import { computed, ref } from 'vue';
import type { Panel } from '../../shared/model/Panel';
import type { FitResult } from '../../view/fit/FitResult';
import { useDock } from '../composables/useDock';
import { slotHolder } from '../../shared/group/slotHolder';
import { editorLink } from '../model/editorLink';
import { groupLabels } from '../model/groupLabels';
import { metaParts } from '../model/metaParts';
import PanelThumb from '../../ui/thumb/PanelThumb.vue';
import CardBody from './CardBody.vue';
import PhaseReadout from './PhaseReadout.vue';
import StateReadout from './StateReadout.vue';
import ToolReadout from './ToolReadout.vue';
import AlertIcon from './icons/AlertIcon.vue';
import LockIcon from './icons/LockIcon.vue';

const props = defineProps<{ panel: Panel; index: number; total: number; selected: boolean }>();
const emit = defineEmits<{ drag: [event: PointerEvent] }>();
const dock = useDock();

function editAttach() {
    location.href = editorLink(dock.state.value, props.panel, 'layout');
}
const holder = computed(() => slotHolder(dock.state.value.panels, props.panel));
/** a locked panel on air in this panel's slot: it cannot go live (the view would not show it) */
const held = computed(() => !!holder.value && !props.panel.display);
function goLive() {
    if (!held.value) dock.toggleLive(props.panel.id);
}
const labels = computed(() => groupLabels(dock.state.value, props.panel));
const fit = ref<FitResult | null>(null);
// shrunk or scrolling text still reads fine: only cut-off text is a problem
const cutOff = computed(() => !!fit.value && fit.value.overflow && fit.value.cut);
</script>

<style lang="scss">
.card { border-radius: 10px; background: var(--card); border: 1px solid var(--line); overflow: hidden; }
.card.selected { background: var(--card-2); border-color: #3a3f4b; }
.card.live { border-color: #7a2b2b; }
.card-row { display: flex; align-items: center; gap: 12px; padding: 10px 10px 10px 12px; }
.drag { display: flex; flex-direction: column; align-items: center; gap: 2px; width: 16px; flex: none; align-self: stretch; justify-content: center; cursor: grab; touch-action: none; user-select: none; }
.num { font-family: var(--mono); font-size: 11px; color: #7d8494; }
.grip { font-size: 11px; line-height: 1; color: #4b5260; letter-spacing: -2px; }
.drag:hover .grip { color: #9aa1b2; }
.lock-badge { position: absolute; top: -4px; left: -4px; z-index: 1; display: inline-flex; width: 16px; height: 16px; align-items: center; justify-content: center; border-radius: 50%; background: #232a3a; border: 1px solid #36405a; color: #a9b8e8; }
.lock-badge svg { width: 10px; height: 10px; }
.lock { flex: none; width: 22px; margin: 0 -6px 0 -4px; height: 44px; border-radius: 8px; display: inline-flex; align-items: center; justify-content: center; background: transparent; border: 1px solid transparent; color: #5c6372; padding: 0; min-height: 0; }
.lock:hover { color: var(--text); }
.lock[aria-pressed='true'] { color: #a9b8e8; background: #232a3a; border-color: #36405a; }
.thumb-wrap { position: relative; flex: none; }
.fit-warn { position: absolute; top: -5px; right: -5px; z-index: 1; display: inline-flex; align-items: center; justify-content: center; width: 18px; height: 18px; border-radius: 50%; background: #dc2626; color: #fff; border: 1px solid #0b0d11; }
.fit-warn svg { width: 12px; height: 12px; }
.card-main { flex: 1; min-width: 0; min-height: 44px; text-align: left; background: transparent; border: 0; padding: 0; display: flex; flex-direction: column; justify-content: center; gap: 3px; }
.name { font-weight: 600; font-size: 13.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
/* the meta line truncates once, at its end; a transient note after it never shrinks and never wraps (so the row height stays put) */
.meta { display: flex; gap: 6px; font-size: 11px; color: var(--muted); white-space: nowrap; overflow: hidden; }
.meta-text { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.meta > span:not(.meta-text) { flex: none; }
.state-readout { display: block; font-size: 11px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.state-readout[hidden] { display: none; }
.group-line { display: flex; flex-wrap: wrap; gap: 2px 6px; align-items: center; min-width: 0; font-size: 11px; white-space: nowrap; }
.group-chip { flex: none; padding: 0 6px; border-radius: 999px; background: #232a3a; border: 1px solid #36405a; color: #a9b8e8; font-size: 10.5px; line-height: 16px; }
.attach-note { color: var(--muted); overflow: hidden; text-overflow: ellipsis; cursor: pointer; }
.attach-note:hover, .attach-note:focus-visible { color: var(--amber); text-decoration: underline; }
.slot-chip { flex: none; padding: 0 6px; border-radius: 999px; border: 1px dashed #36405a; color: var(--muted); font-size: 10.5px; line-height: 16px; }
.readout { display: block; margin-top: 2px; font-family: var(--mono); font-size: 11px; color: var(--amber); font-variant-numeric: tabular-nums; }
.tally {
    flex: none; min-width: 70px; height: 44px; border-radius: 8px; font-family: var(--mono); font-size: 11px; letter-spacing: 0.08em; font-weight: 500;
    background: var(--input); border: 1px solid var(--line-2); color: var(--muted);
}
.tally[aria-disabled='true'] { opacity: 0.4; cursor: not-allowed; }
.tally[aria-pressed='true'] { background: var(--live); border-color: var(--live-line); color: #fff; }
@keyframes pulse { 0% { box-shadow: 0 0 0 0 rgba(255, 77, 77, 0.6); } 70% { box-shadow: 0 0 0 8px rgba(255, 77, 77, 0); } 100% { box-shadow: 0 0 0 0 rgba(255, 77, 77, 0); } }
@media (prefers-reduced-motion: no-preference) {
    .tally[aria-pressed='true'] { animation: pulse 1.6s ease-out infinite; }
}

@media (max-width: 360px) {
    .card-row { gap: 8px; padding-left: 8px; }
    .num { display: none; }
    .tally { min-width: 58px; }
}
</style>
