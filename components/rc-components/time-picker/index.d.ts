import { Component, ReactNode } from 'react';
import { Moment } from 'moment';
import { TimePickerProps } from '../../time-picker';

interface PickerProps extends Omit<TimePickerProps, 'onChange' | 'addon' | 'defaultValue' | 'value'> {
  value?: Moment | null;
  defaultValue?: Moment | null;
  defaultOpen?: boolean;
  showHour?: boolean;
  showMinute?: boolean;
  showSecond?: boolean;
  onChange?: (value: Moment | null) => void;
  onOpen?: (info: { open: boolean }) => void;
  onClose?: (info: { open: boolean }) => void;
  addon?: (panel: TimePickerPanel) => ReactNode;
}

export interface TimePickerPanel extends Component {
  close(): void;
}

export default class Picker extends Component<PickerProps> {
  focus(): void;
  blur(): void;
}
