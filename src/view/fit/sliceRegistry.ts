import type { SliceController } from './SliceController';

/** The sliced background of each rendered .panel element, if it has one. */
export const sliceRegistry = new WeakMap<HTMLElement, SliceController>();
