import { newId } from '../model/newId';
import type { TickerEntry } from './TickerEntry';

/** A new, empty entry; it starts off so a story can be written and then switched on. */
export function newTickerEntry(): TickerEntry {
    return { id: 'e' + newId().slice(1), text: '', enabled: false };
}
