import { CSSProperties, FunctionComponent, ReactNode } from 'react';
import classNames from 'classnames';
import DataSet from 'choerodon-ui/dataset';
import { Panel as RcPanel } from '../rc-components/collapse';

export type CollapsibleType = 'header' | 'icon' | 'disabled';

export interface CollapsePanelProps {
  key: string;
  header: ReactNode;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
  showArrow?: boolean;
  prefixCls?: string;
  forceRender?: boolean;
  id?: string;
  extra?: ReactNode;
  dataSet?: DataSet | DataSet[];
  collapsible?: CollapsibleType;
  hidden?: boolean;
  children?: ReactNode;
}

const CollapsePanel: FunctionComponent<CollapsePanelProps> = function CollapsePanel(props: CollapsePanelProps) {
  const { prefixCls, className = '', showArrow = RcPanel.defaultProps.showArrow } = props;
  const collapsePanelClassName = classNames(
    {
      [`${prefixCls}-no-arrow`]: !showArrow,
    },
    className,
  );
  return <RcPanel {...props} showArrow={showArrow} className={collapsePanelClassName} />;
};

CollapsePanel.displayName = 'CollapsePanel';

export default CollapsePanel;
