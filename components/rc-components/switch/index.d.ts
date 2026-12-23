import { Component, HTMLAttributes, ReactNode } from 'react';

export interface SwitchProps<Value = boolean> extends Omit<HTMLAttributes<HTMLSpanElement>, 'onChange' | 'onClick'> {
  prefixCls?: string;
  checked?: boolean;
  defaultChecked?: boolean;
  checkedChildren?: ReactNode;
  unCheckedChildren?: ReactNode;
  disabled?: boolean;
  autoFocus?: boolean;
  loadingIcon?: ReactNode;
  value?: Value;
  checkedValue?: Value;
  unCheckedValue?: Value;
  onChange?: (value: Value | boolean) => void;
  onClick?: (checked: boolean) => void;
}

export default class Switch<Value = boolean> extends Component<SwitchProps<Value>> {
  focus(): void;
  blur(): void;
}
