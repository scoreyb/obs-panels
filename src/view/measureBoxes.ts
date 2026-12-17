import { createApp, h, nextTick, ref } from 'vue';
import type { PanelBoxInFrame } from '../shared/design/PanelBoxInFrame';
import type { Panel } from '../shared/model/Panel';
import AttachStage from './components/AttachStage.vue';

/**
 * Where the panels sit in a 1920x1080 frame when laid out together (groups resolved), measured by drawing them off screen.
 * The keys are panel ids. Used when something must keep the position a panel has now (leaving a group, deleting its target).
 */
export async function measureBoxes(panels: Panel[]): Promise<Map<string, PanelBoxInFrame>> {
    const host = document.createElement('div');
    host.style.cssText = 'position:fixed;left:-10000px;top:0;width:1920px;height:1080px;visibility:hidden;pointer-events:none';
    document.body.appendChild(host);
    const stage = ref<InstanceType<typeof AttachStage> | null>(null);
    const app = createApp({ render: () => h(AttachStage, { ref: stage, panels }) });
    try {
        app.mount(host);
        await nextTick();
        try {
            await document.fonts?.ready;
        } catch (e) {
            /* fonts unavailable */
        }
        await nextTick();
        const out = new Map<string, PanelBoxInFrame>();
        for (const [id, p] of stage.value?.boxes() ?? []) out.set(id, { x: p.x, y: p.y, w: p.w, h: p.h });
        return out;
    } finally {
        app.unmount();
        host.remove();
    }
}
