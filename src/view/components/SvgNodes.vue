<script lang="ts">
// Renders sanitised SVG (see sanitizeSvg) as elements: attributes and text only, never markup.
import { defineComponent, h, type PropType, type VNode } from 'vue';
import type { SvgNode } from '../svg/SvgNode';

function renderNode(node: SvgNode | string): VNode | string {
    return typeof node === 'string' ? node : h(node.tag, node.attrs, node.children.map(renderNode));
}

export default defineComponent({
    name: 'SvgNodes',
    props: { nodes: { type: Array as PropType<(SvgNode | string)[]>, required: true } },
    setup(props) {
        return () => props.nodes.map(renderNode);
    },
});
</script>
