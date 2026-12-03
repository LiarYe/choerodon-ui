import { ReactNode, CSSProperties, FunctionComponent } from 'react';

export interface OptionProps {
  value?: string;
  key?: string;
  disabled?: boolean;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

const Option: FunctionComponent<OptionProps> = () => null;

export default Option;
