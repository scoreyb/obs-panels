<template>
    <div v-if="editor.groupMode" class="attach-section">
        <h3 class="sub-head">Slot</h3>
        <div class="ctl">
            <label :for="slotId">Slot</label>
            <input :id="slotId" class="input" type="text" maxlength="40" placeholder="none" :value="editor.slot.value" @input="editor.setSlot(($event.target as HTMLInputElement).value)" />
        </div>
        <p class="hint">Members with the same slot replace each other: putting one on air takes the others in that slot off air.</p>
    </div>
    <div v-if="editor.ghosts.value.length || layout.attach" class="attach-section">
        <h3 class="sub-head">Attached to</h3>
        <div class="ctl">
            <label :for="id">Target</label>
            <select :id="id" class="input" :value="layout.attach?.to ?? ''" @change="onTarget(($event.target as HTMLSelectElement).value)">
                <option value="">Nothing (own position)</option>
                <option v-if="layout.attach && !known" :value="layout.attach.to">(missing panel)</option>
                <option v-for="g in editor.ghosts.value" :key="g.key" :value="g.key">{{ g.name }}</option>
            </select>
        </div>
        <template v-if="layout.attach">
            <ChipsControl label="Side" path="layout.attach.side" :options="[['above', 'Above'], ['below', 'Below'], ['left', 'Left'], ['right', 'Right']]" />
            <ChipsControl label="Align" path="layout.attach.align" :options="[['start', 'Start'], ['center', 'Centre'], ['end', 'End'], ['none', 'None']]" />
            <div class="ctl">
                <span class="label">Gap</span>
                <ToolbarStepper label="Gap" unit="px" :value="layout.attach.gap" :min="-1080" :max="1080" :step="4" @set="editor.set('layout.attach.gap', $event)" />
            </div>
            <div class="ctl">
                <span class="label"></span>
                <button type="button" class="btn btn-small" @click="editor.detach()">Detach</button>
            </div>
            <p class="hint">Along its side the panel follows the one it is attached to, so if that one grows or moves this one goes with it. Detach keeps it where it is now.</p>
        </template>
    </div>
</template>

<script setup lang="ts">
// The "Attached to" part of the Layout tab: which other panel (a member of the group, or a ghost) the draft is positioned against,
// on which side, lined up how, how many px apart. Only shown when there is something to attach to.
import { computed, useId } from 'vue';
import { useEditor } from '../../composables/useEditor';
import ToolbarStepper from '../../toolbar/ToolbarStepper.vue';
import ChipsControl from '../controls/ChipsControl.vue';

const editor = useEditor();
const id = useId();
const slotId = useId();
const layout = computed(() => editor.design.value.layout);
const known = computed(() => editor.ghosts.value.some((g) => g.key === layout.value.attach?.to));
function onTarget(key: string) {
    editor.attachTo(key || null);
}
</script>

<style lang="scss">
.attach-section { display: flex; flex-direction: column; gap: 10px; margin-top: 6px; }
</style>
