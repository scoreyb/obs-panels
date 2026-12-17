import type { StateListField } from '../../shared/states/StateListField';
import type { StateTextField } from '../../shared/states/StateTextField';

/** A text field a state can override, as the editor offers it. */
export interface StateFieldChoice {
    key: StateTextField | StateListField;
    label: string;
    /** a list, edited one entry per line */
    list: boolean;
    /** several lines of text */
    multiline: boolean;
}
