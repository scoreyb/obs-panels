import type { AttachAlign } from './AttachAlign';
import type { AttachSide } from './AttachSide';

/**
 * Where a panel sits relative to another member of its group: on `side` of the target, `gap` px (1920 frame units, may be
 * negative) away, lined up with the target's start/centre/end edge or, with 'none', at the panel's own anchor and offset.
 */
export interface DesignAttach {
    /** the member id of the target within the group */
    to: string;
    side: AttachSide;
    align: AttachAlign;
    gap: number;
}
