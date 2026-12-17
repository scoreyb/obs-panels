import type { Design } from '../../shared/design/Design';
import { STATE_LIST_FIELDS } from '../../shared/states/STATE_LIST_FIELDS';
import { STATE_TEXT_FIELDS } from '../../shared/states/STATE_TEXT_FIELDS';
import { conditionText } from '../../shared/states/conditionText';
import { parseCondition } from '../../shared/states/parseCondition';
import { renameTemplateToken } from '../../shared/template/renameTemplateToken';

/** A field or tool was renamed: rewrite it in the states' conditions and in their {tokens}. Mutates the design. */
export function renameTokenInStates(design: Design, old: string, next: string): void {
    for (const s of design.states) {
        const c = parseCondition(s.when);
        if (c && (c.name === old || c.name.startsWith(old + '.'))) s.when = conditionText({ ...c, name: next + c.name.slice(old.length) });
        for (const k of STATE_TEXT_FIELDS) if (typeof s[k] === 'string') s[k] = renameTemplateToken(s[k], old, next);
        for (const k of STATE_LIST_FIELDS) if (Array.isArray(s[k])) s[k] = s[k].map((x) => renameTemplateToken(x, old, next));
    }
}
