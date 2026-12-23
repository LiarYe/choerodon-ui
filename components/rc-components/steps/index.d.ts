import { Component, CSSProperties, FunctionComponent, ReactNode } from 'react';
import { StepProps as BaseStepProps, StepsProps as BaseStepsProps } from '../../steps';

type ProgressDot = boolean | ((iconDot: ReactNode, info: { index: number; status: BaseStepProps['status']; title?: ReactNode; description?: ReactNode }) => ReactNode);

export interface StepProps extends BaseStepProps {
  prefixCls?: string;
  iconPrefix?: string;
  itemWidth?: string | number;
  wrapperStyle?: CSSProperties;
  adjustMarginRight?: number;
  stepNumber?: string | number;
  progressDot?: ProgressDot;
  tailContent?: ReactNode;
  onChange?: (index: number) => void;
  navigation?: boolean;
}

export interface StepsProps extends Omit<BaseStepsProps, 'size' | 'progressDot' | 'onChange'> {
  className?: string;
  size?: string;
  labelPlacement?: 'horizontal' | 'vertical';
  progressDot?: ProgressDot;
  onChange?: (index: number) => void;
  children?: ReactNode;
}

export const Step: FunctionComponent<StepProps>;
export class StepGroup extends Component<StepsProps> {}

declare const Steps: FunctionComponent<StepsProps> & { Step: typeof Step; StepGroup: typeof StepGroup };
export default Steps;
