/** The outcome of checking what was typed into a setting: its value, or why it is not acceptable. */
export type FieldCheck<T> = { ok: true; value: T; error?: undefined } | { ok: false; error: 'invalid' | 'range'; value?: undefined };
