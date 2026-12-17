import { parseTemplate } from './parseTemplate';

export const hasTokens = (str: unknown): boolean => parseTemplate(str).some((p) => p.token);
