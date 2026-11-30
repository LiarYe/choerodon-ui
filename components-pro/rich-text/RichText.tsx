import React, { ReactNode } from 'react';
import { observer } from 'mobx-react';
import { action, observable, toJS, makeObservable } from 'mobx';
import type Quill from 'quill';
import type { Op } from 'quill';
import isEqual from 'lodash/isEqual';
import noop from 'lodash/noop';
import type { ReactQuillProps } from './quill';
import DataSet from '../data-set/DataSet';
import { showValidationMessage } from '../field/utils';
import { ShowValidation } from '../form/enum';
import { FormField, FormFieldProps } from '../field/FormField';
import autobind from '../_util/autobind';
import BaseEditor from './BaseEditor';
import RichTextViewer from './RichTextViewer';
import { randomWord } from './utils';
import { RichTextMode, RichTextToolbarType } from './enum';

export type { ReactQuillProps } from './quill';

export interface RichTextToolbarHookProps {
  id?: string;
  dataSet?: DataSet;
}

export type RichTextToolbarHook = (props: RichTextToolbarHookProps) => ReactNode;

export interface RichTextProps extends FormFieldProps {
  options?: ReactQuillProps;
  mode?: `${RichTextMode}`;
  toolbar?: `${RichTextToolbarType}` | RichTextToolbarHook;
  /**
   * 是否显示边框
   * @default true
   */
  border?: boolean;
  showValidation?: ShowValidation;
}

const defaultRichTextOptions: ReactQuillProps = {
  theme: 'snow',
};

@observer
export default class RichText extends FormField<RichTextProps> {
  constructor(props, context) {
    super(props, context);
    if (!Object.prototype.hasOwnProperty.call(this, 'focused')) Object.assign(this, { focused: undefined });
    makeObservable(this, {
      focused: observable,
      handleRichTextBlur: action.bound,
      handleRichTextFocus: action.bound,
    });
  }

  static displayName = 'RichText';

  static get Quill(): typeof Quill {
    return BaseEditor.Quill;
  }

  static RichTextViewer = RichTextViewer;

  static defaultProps = {
    ...FormField.defaultProps,
    suffixCls: 'rich-text',
    autoFocus: false,
    mode: 'editor',
    border: true,
    toolbar: RichTextToolbarType.normal,
  };

  editor: any;

  focused: boolean;

  toolbarId: string = randomWord(false, 32, 64);

  rtOptions: ReactQuillProps = this.getRichTextOptions(this.props.options);

  getRichTextOptions(options?: ReactQuillProps, toolbar = this.props.toolbar): ReactQuillProps {
    const modules: NonNullable<ReactQuillProps['modules']> = { toolbar: toolbar === RichTextToolbarType.none ? false : { container: `#${this.toolbarId}` }, ...options?.modules };
    const imageDropAndPaste = modules.imageDropAndPaste === false ? { enabled: false } : modules.imageDropAndPaste ?? true;
    return { ...defaultRichTextOptions, ...options, modules: { ...modules, imageDropAndPaste } };
  }

  get border(): boolean | undefined {
    return this.reactiveProps.border;
  }

  showTooltip(e): boolean {
    if (this.showValidation === ShowValidation.tooltip) {
      const message = this.getTooltipValidationMessage();
      if (message) {
        showValidationMessage(e, message, this.reactiveContext.getTooltipTheme('validation'), this.reactiveContext.getTooltipPlacement('validation'), this.getContextConfig);
        return true;
      }
    }
    return false;
  }

  getOmitPropsKeys(): string[] {
    return super.getOmitPropsKeys().concat([
      'defaultValue',
      'value',
      'border',
    ]);
  }

  getOtherProps() {
    const otherProps = super.getOtherProps();
    delete otherProps.disabled;
    return otherProps;
  }

  @autobind
  handleChange(value: Op[]) {
    if (value.length === 0 || (value.length === 1 && value[0].insert === '\n')) {
      this.setValue(null);
    } else {
      this.setValue(value);
    }
  }

  // 禁用与只读表现一致
  // @autobind
  // setDisabled(disabled) {
  //   if(this.element && this.element.editor) {
  //     this.element.editor.getEditor().enable(!disabled);
  //   }
  // }

  @autobind
  elementReference(node) {
    this.element = node?.editor;
  }

  getWrapperClassNames(...args): string {
    const { prefixCls, border, focused } = this;
    return super.getWrapperClassNames(
      {
        [`${prefixCls}-border`]: border,
        [`${prefixCls}-focused`]: focused,
      },
      ...args,
    );
  }

  componentWillReceiveProps(nextProps, nextContext) {
    const { options } = nextProps;
    if (!isEqual(options, this.props.options) || nextProps.toolbar !== this.props.toolbar) {
      this.rtOptions = this.getRichTextOptions(options, nextProps.toolbar);
    }
    super.componentWillReceiveProps(nextProps, nextContext);
  }

  handleRichTextBlur(props) {
    const { onBlur = noop } = this.reactiveProps;
    this.focused = false;
    onBlur(props);
  }

  handleRichTextFocus(props) {
    const { onFocus = noop } = this.reactiveProps;
    if (!this.disabled) this.focused = true;
    onFocus(props);
  }

  renderWrapper(): ReactNode {
    const { dataSet } = this.reactiveProps;
    const { ref, onChange, ...fieldProps } = this.getOtherProps();
    const deltaOps = this.getValue();
    return (
      <div
        {...this.getWrapperProps()}
        onMouseEnter={this.handleMouseEnter}
        onMouseLeave={this.handleMouseLeave}
      >
        <BaseEditor
          {...fieldProps}
          {...this.rtOptions}
          key={JSON.stringify([this.record?.id, this.name])}
          readOnly={this.disabled || this.readOnly || this.rtOptions.readOnly}
          onChange={onChange}
          onEditorChange={this.rtOptions.onChange}
          saveRef={ref}
          toolbarId={this.toolbarId}
          value={toJS(deltaOps)}
          dataSet={dataSet}
          onBlur={this.handleRichTextBlur}
          onFocus={this.handleRichTextFocus}
        />
        {this.renderFloatLabel()}
      </div>
    );
  }
}
