import type { DesignAttach } from '../shared/design/DesignAttach';

/** A panel the group layout looks after: its slot element (where it is rendered) and what the design says about its place. */
export interface AttachSubject {
    id: string;
    group: string | null;
    key: string;
    attach: DesignAttach | null;
    offset: { x: number; y: number };
    /** not shown (the view): laid out as nothing, see AttachItem */
    collapsed?: boolean;
    anchor?: string;
    slot(): HTMLElement | null;
}
