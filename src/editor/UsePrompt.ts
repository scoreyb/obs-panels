/** The question asked after a preset was turned into a custom design: which panels should use the new design. */
export interface UsePrompt {
    /** the new design (library entry) */
    entryId: string;
    presetId: string;
    presetName: string;
    /** how many panels use the preset (this one included) */
    count: number;
}
