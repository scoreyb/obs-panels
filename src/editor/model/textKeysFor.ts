import type { ToolbarTarget } from '../ToolbarTarget';
import { TEXT_KEYS } from './TEXT_KEYS';
import type { TextKeys } from './TextKeys';

/** The type keys the toolbar edits for a target (the title's for the panel itself, which shows no text controls). */
export function textKeysFor(target: ToolbarTarget): TextKeys {
    return TEXT_KEYS[target === 'subtitle' ? 'subtitle' : 'title'];
}
