import type { Panel } from '../../shared/model/Panel';
import { STATE_TEXT_FIELDS } from '../../shared/states/STATE_TEXT_FIELDS';
import { conditionLabel } from '../../shared/states/conditionLabel';
import { matchState } from '../../shared/states/matchState';
import { parseCondition } from '../../shared/states/parseCondition';
import { renderTemplate } from '../../shared/template/renderTemplate';
import { createToolset } from '../../tools/createToolset';
import type { StateReadoutInfo } from './StateReadoutInfo';

const MAX_RESULT = 32;

/** The state that holds right now, for a panel that is on air (null when none holds or it is off air: the default needs no readout). */
export function stateReadout(panel: Panel, now = Date.now()): StateReadoutInfo | null {
    const design = panel.design;
    if (!panel.display || !design.states.length) return null;
    const set = createToolset(design, panel, { now: () => now, shownAt: typeof panel.shownAt === 'number' ? panel.shownAt : now });
    const state = design.states[matchState(design.states, set.raw)];
    const cond = state && parseCondition(state.when);
    if (!state || !cond) return null;
    const first = STATE_TEXT_FIELDS.find((k) => typeof state[k] === 'string' && state[k] !== '');
    const text = first ? renderTemplate(state[first], set.lookup).replace(/\s+/g, ' ').trim() : '';
    return {
        label: conditionLabel(design, cond.name) ?? cond.name,
        not: cond.not,
        result: text.length > MAX_RESULT ? text.slice(0, MAX_RESULT - 1) + '…' : text,
        hide: state.hide === true,
    };
}
