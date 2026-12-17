import type { ParamOption } from '../../shared/params/ParamOption';

/** A choice field's options as the lines of its textarea: "value | label" (just "value" when they are the same). */
export function optionLines(options: ParamOption[]): string {
    return options.map((o) => (o.label === o.value ? o.value : `${o.value} | ${o.label}`)).join('\n');
}
