<template>
    <div class="text" :style="{ alignItems: FLEX[design.layout.align] }">
        <div v-if="content.title" class="layer title" :style="title">
            <BoundText :template="content.title" />
        </div>
        <div v-if="content.subtitle" class="layer subtitle" :style="subtitle">
            <BoundText :template="content.subtitle" />
        </div>
        <div v-if="content.body" class="layer body" :style="subtitle">
            <BoundText :template="content.body" />
        </div>
        <div v-if="content.items.length" class="layer list" :style="subtitle">
            <ul class="list-inner" style="margin: 0; padding: 0 0 0 1.2em">
                <li v-for="(item, i) in content.items" :key="i">
                    <BoundText :template="item" />
                </li>
            </ul>
        </div>
    </div>
</template>

<script setup lang="ts">
// The text layers of a box panel: title, subtitle, body and bullet list.
import type { Design } from '../../shared/design/Design';
import type { PanelContent } from '../../shared/model/PanelContent';
import { FLEX } from '../FLEX';
import { subtitleStyle } from '../subtitleStyle';
import { titleStyle } from '../titleStyle';
import BoundText from './BoundText.vue';

const props = defineProps<{ design: Design; content: PanelContent }>();
const title = titleStyle(props.design.type);
const subtitle = subtitleStyle(props.design.type);
</script>
