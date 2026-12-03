import React, { Component, CSSProperties } from 'react';
import classNames from 'classnames';

export interface ILazyRenderBoxPropTypes {
  children?: React.ReactNode;
  className?: string;
  hidden?: boolean;
  hiddenClassName?: string;
  role?: string;
  style?: CSSProperties;
}

export default class LazyRenderBox extends Component<ILazyRenderBoxPropTypes, any> {
  private host = React.createRef<HTMLDivElement>();

  getHostNode() {
    return this.host.current;
  }

  shouldComponentUpdate(nextProps: ILazyRenderBoxPropTypes) {
    return !!nextProps.hiddenClassName || !nextProps.hidden;
  }

  render() {
    const { hiddenClassName, hidden, className, ...otherProps } = this.props;
    const classString = classNames(className, {
      [hiddenClassName!]: hiddenClassName && hidden,
    });
    return <div ref={this.host} className={classString} {...otherProps} />;
  }
}
