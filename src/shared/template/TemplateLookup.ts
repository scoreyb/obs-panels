/** Where renderTemplate() finds values: a function, a Map or a plain object from name to value. */
export type TemplateLookup = ((name: string) => unknown) | Map<string, unknown> | Record<string, unknown> | null | undefined;
