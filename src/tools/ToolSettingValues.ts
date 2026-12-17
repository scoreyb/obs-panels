import type { ParamValue } from '../shared/params/ParamValue';

/** What a panel sets itself for its design's tools: tool id -> setting name -> value (content.toolSettings). */
export type ToolSettingValues = Record<string, Record<string, ParamValue>>;
