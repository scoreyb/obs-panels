import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue';
import { fitStage } from '../fitStage';

/**
 * The scale that fits the 1920x1080 frame into `wrap` (a box with the frame's aspect ratio), kept up to date while
 * the box is resized. `onChange` runs after each re-measure (e.g. to fit the text again).
 */
export function useStageScale(wrap: Ref<HTMLElement | null>, onChange?: () => void): Ref<number> {
    const scale = ref(1);
    let observer: ResizeObserver | null = null;
    onMounted(() => {
        const el = wrap.value!;
        const measure = () => {
            scale.value = fitStage(el.clientWidth, el.clientHeight);
        };
        measure();
        observer = new ResizeObserver(() => {
            measure();
            onChange?.();
        });
        observer.observe(el);
    });
    onBeforeUnmount(() => observer?.disconnect());
    return scale;
}
