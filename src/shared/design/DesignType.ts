import type { FontId } from './FontId';

export interface DesignType {
    titleFont: FontId;
    bodyFont: FontId;
    titleSize: number;
    subtitleSize: number;
    titleColour: string;
    subtitleColour: string;
    titleWeight: number;
    subtitleWeight: number;
    letterSpacing: number;
    subtitleSpacing: number;
    uppercase: boolean;
    subtitleUppercase: boolean;
    titleItalic: boolean;
    subtitleItalic: boolean;
}
