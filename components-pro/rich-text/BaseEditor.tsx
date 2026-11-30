import React, { Component } from 'react';
import { observer } from 'mobx-react';
import type ReactQuillComponent from 'react-quill-new';
import type Quill from 'quill';
import type { Op, Range } from 'quill';
import 'react-quill-new/dist/quill.snow.css';
import isEqual from 'lodash/isEqual';
import omit from 'lodash/omit';
import { getConfig } from 'choerodon-ui/lib/configure/utils';
import type { EditorRef, EditorView, ReactQuillProps } from './quill';
import ImagePreview from './ImagePreview';
import QuillImageDropAndPaste from './utils/imageDropAndPaste';
import autobind from '../_util/autobind';
import RichTextViewer, { PreviewContent } from './RichTextViewer';
import { previewHtmlFilter } from './utils';
import { RichTextToolbarType } from './enum';
import type { RichTextToolbarHook } from './RichText';
import Toolbar from './toolbar';
import DataSet from '../data-set/DataSet';
import Record from '../data-set/Record';

let wrapper: typeof ReactQuillComponent | undefined;

function getReactQuill() {
  if (!wrapper && typeof window !== 'undefined' && typeof document !== 'undefined') {
    // Keep the DOM-dependent ESM package behind a synchronous browser bundler boundary.
    // eslint-disable-next-line global-require, @typescript-eslint/no-var-requires
    const { default: ReactQuill }: typeof import('react-quill-new') = require('react-quill-new');
    ReactQuill.Quill.register('modules/imageDropAndPaste', QuillImageDropAndPaste);
    wrapper = class extends ReactQuill {
      destroyEditor() {
        const module = this.editor?.getModule('imageDropAndPaste') as QuillImageDropAndPaste | undefined;
        module?.destroy?.();
        super.destroyEditor();
      }
    };
  }
  return wrapper;
}

export type RichTextValue = string | Op[] | { ops: Op[] } | null;

export interface BaseEditorProps extends Omit<ReactQuillProps, 'value' | 'defaultValue' | 'onChange'> {
  dataSet?: DataSet;
  record?: Record;
  value?: RichTextValue;
  defaultValue?: RichTextValue;
  saveRef?: (ref: EditorRef | null) => void;
  onChange?: (ops: Op[]) => void;
  onEditorChange?: ReactQuillProps['onChange'];
  scrollingContainer?: string | HTMLElement;
  autoFocus?: boolean;
  mode?: 'preview' | 'editor';
  toolbarId?: string;
  toolbar?: `${RichTextToolbarType}` | RichTextToolbarHook;
}

function editorConfig({ modules, formats, bounds, theme, children, toolbarId, toolbar }: BaseEditorProps) {
  return { modules, formats, bounds, theme, children, toolbarId, toolbar };
}

function restoreSelection(editor: Quill, selection: Range) {
  const end = editor.getLength() - 1;
  const index = Math.min(selection.index, end);
  editor.setSelection(index, Math.min(selection.length, end - index), 'silent');
}

@observer
export default class BaseEditor extends Component<BaseEditorProps> {
  static get Quill(): typeof Quill {
    const ReactQuill = getReactQuill();
    if (!ReactQuill) throw new Error('RichText.Quill is only available in the browser');
    return ReactQuill.Quill;
  }

  state = { mounted: false, generation: 0, config: editorConfig(this.props) };

  static getDerivedStateFromProps(props: BaseEditorProps, state: BaseEditor['state']) {
    const config = editorConfig(props);
    return isEqual(config, state.config) ? null : { config, generation: state.generation + 1 };
  }

  private snapshot?: { ops: Op[]; selection: Range | null };

  editor: EditorRef | null = null;

  // Quill may canonicalize the input (notably by appending a terminal newline).
  private applied?: { input: RichTextValue | undefined; ops: Op[] };

  private writing = false;

  private attachedRef?: BaseEditorProps['saveRef'];

  @autobind
  setValue(value?: RichTextValue) {
    const editor = this.editor?.editor;
    if (!editor) return;
    const current = editor.getContents().ops;
    if (this.applied && isEqual(value, this.applied.input) && isEqual(current, this.applied.ops)) return;
    const ops = typeof value === 'string' ? editor.clipboard.convert({ html: value }).ops : (Array.isArray(value) ? value : value?.ops) || [];
    if (!isEqual(current, ops)) {
      const selection = editor.getSelection();
      this.writing = true;
      try {
        editor.setContents(ops, 'silent');
        if (selection) restoreSelection(editor, selection);
      } finally {
        this.writing = false;
      }
    }
    this.applied = { input: value, ops: editor.getContents().ops };
  }

  @autobind
  handleRichTextChange(html, delta, source, editor: EditorView) {
    if (!this.editor || this.writing || source === 'silent') return;
    const ops = editor.getContents().ops;
    const { onChange, onEditorChange } = this.props;
    onEditorChange?.(html, delta, source, editor);
    onChange?.(ops);
  }

  getSnapshotBeforeUpdate(prevProps: BaseEditorProps, prevState: BaseEditor['state']) {
    const { generation } = this.state;
    const { mode } = this.props;
    const editor = this.editor?.editor;
    if (editor && (prevState.generation !== generation || prevProps.mode !== mode)) {
      this.snapshot = { ops: editor.getContents().ops, selection: editor.getSelection() };
    }
    return null;
  }

  componentDidUpdate() {
    const { value, saveRef } = this.props;
    if ('value' in this.props) this.setValue(value);
    if (this.editor && this.attachedRef !== saveRef) {
      this.attachedRef?.(null);
      this.attachedRef = saveRef;
      saveRef?.(this.editor);
    }
  }

  componentDidMount() {
    this.setState({ mounted: true });
  }

  blur() {
    this.editor?.blur();
  }

  @autobind
  saveRef(ref: EditorRef | null) {
    this.editor = ref;
    const { value, defaultValue, autoFocus, saveRef } = this.props;
    if (ref) {
      const snapshot = this.snapshot;
      this.snapshot = undefined;
      this.applied = undefined;
      this.setValue('value' in this.props ? value : snapshot?.ops ?? defaultValue);
      ref.getEditor().history?.clear();
      if (snapshot?.selection) restoreSelection(ref.getEditor(), snapshot.selection);
      else if (!snapshot && autoFocus) ref.focus();
      this.attachedRef = saveRef;
      saveRef?.(ref);
    } else {
      this.attachedRef?.(null);
      this.attachedRef = undefined;
    }
  }

  renderContent(): React.ReactElement | null {
    const { style, className, toolbarId, toolbar, dataSet, value, defaultValue, mode } = this.props;
    const { mounted } = this.state;
    if (mode === 'preview') {
      const input = 'value' in this.props ? value : this.editor?.editor?.getContents().ops ?? this.snapshot?.ops ?? defaultValue;
      if (typeof input === 'string') return <PreviewContent style={style} content={previewHtmlFilter.process(input)} />;
      return <RichTextViewer style={style} deltaOps={Array.isArray(input) ? input : input?.ops} />;
    }
    const { generation } = this.state;
    if (!mounted) return null;
    const ReactQuill = getReactQuill();
    if (!ReactQuill) return null;
    const options = omit(this.props, ['toolbar', 'toolbarId', 'dataSet', 'record', 'className', 'defaultValue', 'onChange', 'onEditorChange', 'value', 'saveRef', 'autoFocus', 'mode', 'scrollingContainer']);
    return (
      <React.Fragment key={generation}>
        <Toolbar id={toolbarId} dataSet={dataSet} toolbar={toolbar} prefixCls={className} fontFamilies={getConfig('richTextFontFamilies')} />
        <ReactQuill {...options} className={`${className}-quill`} ref={this.saveRef} onChange={this.handleRichTextChange} />
      </React.Fragment>
    );
  }

  render(): React.ReactElement {
    const { className, mode } = this.props;
    const content = this.renderContent();
    if (mode === 'preview') return <div className={className}>{content}</div>;
    return (
      <ImagePreview>
        {onClick => <div className={className} onClick={onClick}>{content}</div>}
      </ImagePreview>
    );
  }
}
