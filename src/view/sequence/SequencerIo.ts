/** What a GroupSequencer needs from the view. */
export interface SequencerIo {
    /** tell the view what each member is now doing */
    apply(patch: Record<string, { air?: boolean; collapsed?: boolean }>): void;
    /** resolves when the members' exit animations have finished (they were just told to go off air) */
    exited(ids: string[]): Promise<void>;
    /** resolves with whether anything was placed differently once the layout has been re-measured */
    relayout(): Promise<boolean>;
    /** resolves after `ms` */
    wait(ms: number): Promise<void>;
    /** reduced motion: no waiting between steps */
    reduced(): boolean;
}
