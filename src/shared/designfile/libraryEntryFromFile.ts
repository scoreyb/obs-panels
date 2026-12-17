import type { LibraryEntry } from '../model/LibraryEntry';
import { newId } from '../model/newId';
import { normalizeLibraryEntry } from '../model/normalizeLibraryEntry';
import type { ParsedDesignFile } from './ParsedDesignFile';

/** A library entry for a parsed design file. */
export function libraryEntryFromFile(parsed: ParsedDesignFile): LibraryEntry {
    return normalizeLibraryEntry({ id: newId(), name: parsed.name, design: parsed.design, sampleContent: parsed.sampleContent, createdAt: Date.now() });
}
