import type { SlicePct } from '../../shared/slice/SlicePct';

/** The ribbon's angled end and shine stripe are a fixed cap (the right 21% of the artwork). */
export const RIBBON_SLICE: SlicePct = { top: 0, right: (64 / 300) * 100, bottom: 0, left: 0 };
