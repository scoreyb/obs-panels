// A tool module says which settings it has and which values it publishes; nothing in a design is ever code.
//   ctx: { now(), shownAt, rng(), state, params(name), onChange() }
// Setting values of the number, duration, choice, toggle and colour types may be a template such as "{minutes}m":
// it is filled from the design's params, then read as that type (see resolveToolConfig).

import type { Param } from '../shared/params/Param';
import type { ToolContext } from './ToolContext';
import type { ToolInstance } from './ToolInstance';
import type { ToolSettings } from './ToolSettings';
import type { ToolStateEntry } from './ToolStateEntry';
import type { ToolValueDef } from './ToolValueDef';

export interface ToolModule {
    kind: string;
    label: string;
    settings: Param[];
    values: ToolValueDef[];
    create(config: ToolSettings, ctx: ToolContext): ToolInstance;
    /** false for tools that change only when someone presses a button in the dock */
    ticks?: boolean;
    /** buttons shown in the dock: [action, label] */
    actions?: [string, string][];
    /** the panel's saved state for this tool after an action */
    act?(action: string, config: ToolSettings, state: ToolStateEntry): ToolStateEntry;
}
