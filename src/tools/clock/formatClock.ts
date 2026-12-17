import { formatDatePattern } from '../../shared/template/formatDatePattern';
import { clockPattern } from './clockPattern';

/** The time of day in the clock tool's own format (12 or 24 hour, with or without seconds). */
export function formatClock(date: Date, format: string, seconds: boolean): string {
    return formatDatePattern(date, clockPattern(format, seconds));
}
