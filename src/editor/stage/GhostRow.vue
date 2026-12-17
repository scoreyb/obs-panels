<template>
    <div v-if="editor.groupDraft || editor.ghosts.value.length" class="ghost-row" role="group" aria-label="Ghosts and group members">
        <template v-if="editor.groupDraft">
            <span class="ghost-label">Member</span>
            <button
                v-for="m in editor.groupDraft.value.members" :key="m.memberId" type="button" class="seg member-chip" :aria-pressed="editor.activeMember.value === m.memberId"
                @click="editor.switchMember(m.memberId)"
            >{{ m.name }}</button>
        </template>
        <template v-if="editor.ghosts.value.length">
            <span class="ghost-label">Ghosts</span>
            <button
                v-for="g in editor.ghosts.value" :key="g.key" type="button" class="seg ghost-toggle" :aria-pressed="editor.ghostOn.value.includes(g.key)"
                :title="'Show ' + g.name + ' dimmed on the stage and snap to it'" @click="editor.toggleGhost(g.key)"
            >{{ g.name }}</button>
        </template>
    </div>
</template>

<script setup lang="ts">
// The row above the stage: the members of the group being edited (to switch between), and a toggle for each other panel of the
// group, or other dock panel, to show dimmed on the stage. Panels shown are snapped to; dropping against one attaches to it.
import { useEditor } from '../composables/useEditor';

const editor = useEditor();
</script>

<style lang="scss">
.ghost-row { display: flex; flex-wrap: wrap; gap: 6px 8px; align-items: center; font-size: 12px; color: var(--muted); }
.ghost-label { font-family: var(--mono); font-size: 10.5px; letter-spacing: 0.08em; text-transform: uppercase; }
.ghost-row .seg { border: 1px solid #262a33; background: #181b21; }
.ghost-row .seg[aria-pressed='true'] { border-color: var(--amber); }
</style>
