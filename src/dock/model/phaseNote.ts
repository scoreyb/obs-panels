import type { Panel } from '../../shared/model/Panel';
import type { PhaseReport } from '../../shared/sync/PhaseReport';

/** a report older than this is not believed (the view may have closed in the middle of a transition) */
const STALE_MS = 10_000;

/**
 * Whether a transition is playing for a card: `leaving` while the panel's exit plays (or is about to), `coming-on` while its entrance
 * plays or it waits for the panel before it to finish leaving. `report` is the latest word from the view (null: none heard).
 */
export function phaseNote(panel: Panel, report: { report: PhaseReport; at: number } | null, now: number): 'leaving' | 'coming-on' | null {
    if (!report || now - report.at > STALE_MS) return null;
    const phase = report.report.phases[panel.id];
    if (phase === 'exiting') return 'leaving';
    if (phase === 'entering' || report.report.waiting.includes(panel.id)) return panel.display ? 'coming-on' : null;
    return null;
}
