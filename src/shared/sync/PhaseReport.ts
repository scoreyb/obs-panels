import type { Phase } from './Phase';

/** What the view tells the dock about transitions: each panel's presented phase, and the panels that are wanted but still waiting for their turn. */
export interface PhaseReport {
    phases: Record<string, Phase>;
    waiting: string[];
}
