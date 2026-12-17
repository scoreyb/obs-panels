import type { Nat } from '../../shared/slice/Nat';
import type { SliceCapSizes } from '../../shared/slice/SliceCapSizes';

/** Where a sliced background's cap lines are, as the fitter last laid it out (px inside the panel). */
export interface SliceInfo {
    /** cap sizes and the box they were laid out for (Hs: the height the caps were sized against) */
    caps: SliceCapSizes & { W: number; H: number; Hs: number };
    nat: Nat;
}
