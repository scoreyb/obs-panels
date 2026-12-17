import type { StateListField } from './StateListField';
import type { StateTextField } from './StateTextField';

/**
 * One state of a design: while `when` holds, the fields it sets replace the panel's own (the first state that holds wins).
 * A field a state does not set is left alone; an empty string or list shows nothing. `hide` takes the whole panel off the view.
 */
export type DesignState = { when: string; hide?: boolean } & { [K in StateTextField]?: string } & { [K in StateListField]?: string[] } & { [unknown: string]: unknown };
