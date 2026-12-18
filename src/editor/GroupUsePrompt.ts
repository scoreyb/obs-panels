/** The question asked after Save turned a preset group into a custom group: which dock instances of the preset should use it. */
export interface GroupUsePrompt {
    /** the new custom group */
    groupId: string;
    presetId: string;
    presetName: string;
    /** how many dock instances of the preset there are */
    count: number;
    /** the panel the editor was opened from is one of them (so "these panels only" means something) */
    hasPanel: boolean;
}
