/** What the shared state asks of one panel. */
export interface WantedPanel {
    /** on air: `display` is true and no state hides the panel */
    on: boolean;
    /** the group instance the panel belongs to (null: none) */
    group: string | null;
    /** panels of one group instance with the same slot are never on air together */
    slot: string | null;
    /** locked in the dock: it wins its slot, so a newcomer never takes it off air */
    locked?: boolean;
}
