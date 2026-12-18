import type { PhaseReport } from '../../shared/sync/PhaseReport';
import type { PanelHandle } from './PanelHandle';

/** What the director needs from the view. */
export interface DirectorPort {
    /** the rendered panel (undefined: it has been removed) */
    panel(id: string): PanelHandle | undefined;
    /** the group members that are laid out as nothing, by id; the view lays the group out again (the move glides) */
    setCollapsed(collapsed: ReadonlyMap<string, boolean>): void;
    /** resolves with whether anything was placed differently once the layout has been measured again */
    relayout(): Promise<boolean>;
    /** resolves after `ms` */
    wait(ms: number): Promise<void>;
    /** the time in ms */
    now(): number;
    /** the user asked for reduced motion: everything changes at once */
    reduced(): boolean;
    /** what is on screen has changed */
    report(report: PhaseReport): void;
}
