import type { FormattedValue } from './FormattedValue';

/**
 * Wrap a value with the format used when the template names none (e.g. a duration shows as mm:ss).
 * `raw` is what {name|value} gives instead (a choice shows its label but has a value).
 */
export const withFormat = (value: unknown, format: string, raw?: unknown): FormattedValue => ({ __fmt: true, value, format, raw });
