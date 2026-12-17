/** The suggested name of a copy of a design: "<name> copy". */
export const copyName = (name: string): string => `${name.trim() || 'Untitled design'} copy`.slice(0, 100);
