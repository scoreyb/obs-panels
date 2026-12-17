<script lang="ts">
// A piece of panel text that may hold {placeholders}. It is a bare text node (no element around it), so the text
// fitter can move it around and it still updates in place when a value changes (a clock ticking).
import { computed, createTextVNode, defineComponent, inject, watch } from 'vue';
import { hasTokens } from '../../shared/template/hasTokens';
import { renderTemplate } from '../../shared/template/renderTemplate';
import { PanelContextKey } from '../PanelContextKey';

/** What a text's width depends on once digits are told apart from nothing: digits are tabular, so only this changes the layout. */
const shapeOf = (text: string) => text.replace(/\d/g, '0');

export default defineComponent({
    name: 'BoundText',
    props: {
        template: { type: String, required: true },
        /** post-process the text (the badge ring repeats and upper-cases its label) */
        map: { type: Function as unknown as () => (text: string) => string, default: (t: string) => t },
    },
    setup(props) {
        const ctx = inject(PanelContextKey)!;
        const bound = computed(() => hasTokens(props.template));
        const text = computed(() => {
            if (bound.value && ctx.needsTick.value) void ctx.tick.value;
            return props.map(renderTemplate(props.template, ctx.lookup));
        });
        // the box is measured again only when the shape of the text changed, not when digits merely tick
        watch(text, (now, before) => { if (shapeOf(now) !== shapeOf(before)) ctx.requestFit(); }, { flush: 'post' });
        return () => createTextVNode(text.value);
    },
});
</script>
