import { expect, test } from 'vitest';
import { defaultPanel } from '../../src/shared/model/defaultPanel';
import type { PhaseReport } from '../../src/shared/sync/PhaseReport';
import { phaseNote } from '../../src/dock/model/phaseNote';

const panel = (display: boolean) => ({ ...defaultPanel('classic'), id: 'p', display });
const heard = (report: PhaseReport, at = 1000) => ({ report, at });

test('a card says Leaving while its exit plays and Coming on while its entrance plays or it waits for its turn', () => {
    expect(phaseNote(panel(false), heard({ phases: { p: 'exiting' }, waiting: [] }), 2000)).toBe('leaving');
    expect(phaseNote(panel(true), heard({ phases: { p: 'entering' }, waiting: [] }), 2000)).toBe('coming-on');
    expect(phaseNote(panel(true), heard({ phases: { p: 'off' }, waiting: ['p'] }), 2000)).toBe('coming-on');
});

test('nothing is said at rest, without a report, or when the report is old', () => {
    expect(phaseNote(panel(true), heard({ phases: { p: 'on' }, waiting: [] }), 2000)).toBeNull();
    expect(phaseNote(panel(false), heard({ phases: { p: 'off' }, waiting: [] }), 2000)).toBeNull();
    expect(phaseNote(panel(true), null, 2000)).toBeNull();
    expect(phaseNote(panel(false), heard({ phases: { p: 'exiting' }, waiting: [] }, 1000), 20_000)).toBeNull();
});

test('a panel that was switched off again while its entrance was still playing is not said to be coming on', () => {
    expect(phaseNote(panel(false), heard({ phases: { p: 'entering' }, waiting: [] }), 2000)).toBeNull();
});
