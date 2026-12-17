import type { Ref } from 'vue';
import type { SliceController } from './fit/SliceController';

/** What a rendered panel's parts get from the slot that holds them (provided by PanelRender). */
export interface PanelContext {
    /** resolves a placeholder name to a value (design params and tool values) */
    lookup(name: string): unknown;
    /** counts up while time-dependent tools are running; read it to re-render with the clock */
    tick: Ref<number>;
    /** true when some tool's values change with time */
    needsTick: Ref<boolean>;
    /** a ticker reports the entries it has on its track (at every loop wrap) */
    playing(entries: { id: string; text: string }[]): void;
    /** the text no longer has the same shape: measure the box again */
    requestFit(): void;
    /** a sliced background announces itself so the fitter can size its caps */
    setSlice(ctrl: SliceController | null): void;
}
