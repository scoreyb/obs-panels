import type { Panel } from '../model/Panel';
import { groupMates } from './groupMates';

/** The panels of the same group instance that are attached to `panel`. */
export const dependentsOf = (panels: Panel[], panel: Panel): Panel[] =>
    groupMates(panels, panel).filter((p) => p.design.layout.attach?.to === panel.group?.memberId);
