import type { Nat } from '../../shared/slice/Nat';
import type { SliceCapSizes } from '../../shared/slice/SliceCapSizes';
import type { SlicePct } from '../../shared/slice/SlicePct';

/** A 9-sliced background, as the fitter sees it: it sets the cap sizes and keeps the text out of them. */
export interface SliceController {
    /** natural size of the source (null until an image has loaded) */
    nat: Nat | null;
    pct: SlicePct;
    /** the .bg element that holds it */
    bg: HTMLElement | null;
    /** the designed height of the panel (0: none) */
    designH: number;
    /** the caps last laid out, for the editor's guides */
    caps?: SliceCapSizes & { W: number; H: number; Hs: number };
    apply(caps: SliceCapSizes, W: number, H: number): void;
}
