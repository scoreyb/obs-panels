import type { Param } from '../../shared/params/Param';
import type { ParamValue } from '../../shared/params/ParamValue';

/** One input of a card's Tools section: a tool setting the design leaves to the dock. */
export interface ToolInput {
    toolId: string;
    /** the kind of tool, e.g. "Rotate" */
    tool: string;
    setting: Param;
    /** what the panel runs with now (its own value, else the design's) */
    value: ParamValue;
}
