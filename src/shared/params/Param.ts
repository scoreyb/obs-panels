import type { ParamOption } from './ParamOption';
import type { ParamType } from './ParamType';
import type { ParamValue } from './ParamValue';

/** A setting a design declares (or a tool setting, which is written the same way). Which optional fields exist depends on `type`. */
export interface Param {
    id: string;
    label: string;
    type: ParamType;
    default: ParamValue;
    min?: number;
    max?: number;
    step?: number;
    unit?: string;
    options?: ParamOption[];
    help?: string;
}
