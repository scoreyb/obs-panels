/** What a typed name becomes as a field or tool id: lower case, letters/digits/_, starting with a letter, 32 characters at most. */
export function toFieldId(text: string): string {
    return text.trim().toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/^[^a-z]+/, '').slice(0, 32);
}
