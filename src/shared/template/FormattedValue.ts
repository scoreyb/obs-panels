/** A value wrapped with the format used when the template names none (see withFormat). */
export interface FormattedValue {
    __fmt: true;
    value: unknown;
    format: string;
    raw?: unknown;
}
