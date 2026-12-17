/** A message in the red banner; the words live in the banner's template. */
export type EditorNotice =
    | { kind: 'missing-panel' }
    | { kind: 'missing-group' }
    | { kind: 'panel-deleted' }
    | { kind: 'id-taken'; id: string; what: 'field' | 'tool' }
    | { kind: 'id-invalid'; what: 'field' | 'tool' }
    | { kind: 'text'; message: string };
