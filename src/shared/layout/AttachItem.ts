import type { DesignAttach } from '../design/DesignAttach';

/** What the resolver needs to know about one rendered panel (frame coordinates, design px). */
export interface AttachItem {
    id: string;
    /** the group instance it belongs to (null: none, so it is never attached) */
    group: string | null;
    /** its member id within the group */
    key: string;
    attach: DesignAttach | null;
    /** its top-left with a zero offset (where its anchor puts it) */
    zero: { x: number; y: number };
    /** its own anchor offset */
    offset: { x: number; y: number };
    size: { w: number; h: number };
    /** not shown: counts as zero size, so what is attached to it attaches to its own target instead */
    collapsed?: boolean;
    /** its anchor (where a collapsed panel with no target of its own sits) */
    anchor?: string;
}
