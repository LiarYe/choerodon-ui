import { Component, ReactNode } from 'react';
import { TooltipProps } from '../../tooltip';

interface RcTooltipProps extends Omit<TooltipProps, 'trigger'> {
  trigger?: string | string[];
  arrowContent?: ReactNode;
  destroyTooltipOnHide?: boolean;
  afterVisibleChange?: (visible: boolean) => void;
  onPopupAlign?: (node: HTMLElement, align: object) => void;
}

export default class Tooltip extends Component<RcTooltipProps> {
  getPopupDomNode(): HTMLElement | null;
  getHostNode(): Element | null;
}
