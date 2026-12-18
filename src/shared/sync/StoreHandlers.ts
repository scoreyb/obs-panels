import type { AppState } from '../model/AppState';
import type { PhaseReport } from './PhaseReport';

export interface StoreHandlers {
    /** origin: 'local' | 'remote' | 'init' */
    onState(state: AppState, origin: 'local' | 'remote' | 'init'): void;
    /** commands such as reload */
    onCommand?(name: string, payload?: unknown): void;
    /** the view says which ticker entries are on the track of a panel */
    onTicker?(panelId: string, entries: { id: string; text: string }[]): void;
    /** the view says what each panel is doing on screen (a transition may be playing) */
    onPhases?(report: PhaseReport): void;
    /** the dock asked whether the view is alive (the view may answer with what it is showing) */
    onPing?(): void;
    /** persistence problems */
    onError?(message: string): void;
}
