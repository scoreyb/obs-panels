import type { Panel } from '../model/Panel';

/** The other panels of the same group instance as `panel`. */
export const groupMates = (panels: Panel[], panel: Panel): Panel[] =>
    panel.group ? panels.filter((p) => p !== panel && p.id !== panel.id && p.group?.instanceId === panel.group!.instanceId) : [];
