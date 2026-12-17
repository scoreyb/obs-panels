import type { InjectionKey } from 'vue';
import type { Editor } from './Editor';

export const EditorKey: InjectionKey<Editor> = Symbol('editor');
