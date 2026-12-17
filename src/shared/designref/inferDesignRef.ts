import type { Design } from '../design/Design';
import type { LibraryEntry } from '../model/LibraryEntry';
import { PRESETS } from '../presets/PRESETS';
import type { DesignRef } from './DesignRef';
import { sameLook } from './sameLook';

/** Work out which design a panel with no reference uses: the preset it still equals, else a library design it equals, else none. */
export function inferDesignRef(design: Design, library: Pick<LibraryEntry, 'id' | 'design'>[] = []): DesignRef | null {
    const preset = PRESETS.find((p) => p.id === design.presetId);
    if (preset && sameLook(design, preset.design)) return { kind: 'preset', id: preset.id };
    const entry = library.find((e) => sameLook(design, e.design));
    return entry ? { kind: 'custom', id: entry.id } : null;
}
