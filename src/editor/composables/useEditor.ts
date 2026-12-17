import { inject } from 'vue';
import type { Editor } from '../Editor';
import { EditorKey } from '../EditorKey';

/** The editor the page provides (see useEditorStore). */
export function useEditor(): Editor {
    const editor = inject(EditorKey);
    if (!editor) throw new Error('The editor is not provided');
    return editor;
}
