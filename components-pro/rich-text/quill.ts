import type Quill from 'quill';
import type { Delta, EmitterSource, QuillOptions, Range } from 'quill';
import type { CSSProperties, EventHandler, ReactElement } from 'react';

export type EditorView = Pick<Quill, 'getContents' | 'getText' | 'getLength' | 'getBounds' | 'getSelection' | 'getSemanticHTML'> & { getHTML(): string };
export interface EditorRef {
  editor?: Quill;
  getEditor(): Quill;
  focus(): void;
  blur(): void;
}

type SelectionCallback = (range: Range | null, source: EmitterSource, editor: EditorView) => void;
export interface ReactQuillProps {
  bounds?: string | HTMLElement;
  children?: ReactElement<any>;
  className?: string;
  defaultValue?: string | Delta;
  formats?: string[];
  id?: string;
  modules?: QuillOptions['modules'];
  onChange?: (html: string, delta: Delta, source: EmitterSource, editor: EditorView) => void;
  onChangeSelection?: SelectionCallback;
  onFocus?: SelectionCallback;
  onBlur?: SelectionCallback;
  onKeyDown?: EventHandler<any>;
  onKeyPress?: EventHandler<any>;
  onKeyUp?: EventHandler<any>;
  placeholder?: string;
  preserveWhitespace?: boolean;
  readOnly?: boolean;
  /** Accepted for compatibility; Quill 2 detects the scrolling ancestor. */
  scrollingContainer?: string | HTMLElement;
  style?: CSSProperties;
  tabIndex?: number;
  theme?: string;
  value?: string | Delta;
  useSemanticHTML?: boolean;
}

export type { default, default as Quill, Delta, Delta as DeltaStatic, Range as RangeStatic } from 'quill';
export type { Bounds as BoundsStatic, EmitterSource as Sources, Op as DeltaOperation, QuillOptions as QuillOptionsStatic } from 'quill';

export type ClipboardStatic = Quill['clipboard'];
export type KeyboardStatic = Quill['keyboard'];
export type Key = Extract<Parameters<KeyboardStatic['addBinding']>[0], object>;
export type EventEmitter = Pick<Quill, 'on' | 'once' | 'off'>;
export type TextChangeHandler = (delta: Delta, oldContents: Delta, source: EmitterSource) => void;
export type SelectionChangeHandler = (range: Range | null, oldRange: Range | null, source: EmitterSource) => void;
export type EditorChangeHandler = (...args:
  ['text-change', ...Parameters<TextChangeHandler>] | ['selection-change', ...Parameters<SelectionChangeHandler>]
) => void;
export interface StringMap { [key: string]: any }
export interface OptionalAttributes { attributes?: StringMap }
