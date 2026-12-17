import React, { Children, cloneElement, Component } from 'react';
import classNames from 'classnames';
import CollapsePanel from './Panel';
import openAnimationFactory from './openAnimationFactory';
import ConfigContext from '../../config-provider/ConfigContext';

function toArray(activeKey) {
  let currentActiveKey = activeKey;
  if (!Array.isArray(currentActiveKey)) {
    currentActiveKey = currentActiveKey ? [currentActiveKey] : [];
  }
  return currentActiveKey;
}

export default class Collapse extends Component {
  static get contextType() {
    return ConfigContext;
  }

  static defaultProps = {
    prefixCls: 'rc-collapse',
    onChange() {
    },
    accordion: false,
    destroyInactivePanel: false,
  };

  static Panel = CollapsePanel;

  context;

  constructor(props) {
    super(props);

    const { activeKey, defaultActiveKey } = this.props;
    let currentActiveKey = defaultActiveKey;
    if ('activeKey' in this.props) {
      currentActiveKey = activeKey;
    }
    currentActiveKey = toArray(currentActiveKey);

    // `activeKey` 镜像：自动批处理（React 18+ createRoot）下，同一批次内的多次
    // 状态变更若各自读取 `this.state.activeKey` 会读到过期值并互相覆盖。
    // 镜像作为同步读取的真源，state 仅用于渲染。
    this.activeKey = currentActiveKey;

    this.state = {
      openAnimation: this.props.openAnimation || openAnimationFactory(this.props.prefixCls),
      activeKey: currentActiveKey,
    };
  }

  componentWillReceiveProps(nextProps) {
    if ('activeKey' in nextProps) {
      this.activeKey = toArray(nextProps.activeKey);
      this.setState({
        activeKey: this.activeKey,
      });
    }
    if ('openAnimation' in nextProps) {
      this.setState({
        openAnimation: nextProps.openAnimation,
      });
    }
  }

  getActiveKey() {
    if ('activeKey' in this.props) {
      return toArray(this.props.activeKey);
    }
    return this.activeKey;
  }

  onClickItem = (key) => {
    let activeKey = this.getActiveKey();
    if (this.props.accordion) {
      activeKey = activeKey[0] === key ? [] : [key];
    } else {
      activeKey = [...activeKey];
      const index = activeKey.indexOf(key);
      const isActive = index > -1;
      if (isActive) {
        // remove active state
        activeKey.splice(index, 1);
      } else {
        activeKey.push(key);
      }
    }
    this.setActiveKey(activeKey);
  };

  // 幂等展开：仅在未展开时展开，不切换。用于校验上报等外部自动展开场景，
  // 避免同一批次内重复上报（如 validate 与 validateSelf）触发二次切换把面板又收起。
  onItemExpand = (key) => {
    const activeKey = this.getActiveKey();
    if (activeKey.indexOf(key) > -1) {
      return;
    }
    this.setActiveKey(this.props.accordion ? [key] : [...activeKey, key]);
  };

  getItems() {
    const activeKey = this.state.activeKey;
    const { prefixCls, accordion, destroyInactivePanel, expandIcon, expandIconPosition } = this.props;
    const newChildren = [];
    const { getConfig } = this.context;

    Children.forEach(this.props.children, (child, index) => {
      if (!child) return;
      // If there is no key provide, use the panel order as default key
      const key = child.key || String(index);
      const { header, headerClass, disabled, collapsible } = child.props;
      let isActive = false;
      if (accordion) {
        isActive = activeKey[0] === key;
      } else {
        isActive = activeKey.indexOf(key) > -1;
      }

      const trigger = collapsible || this.props.collapsible || this.props.trigger || getConfig('collapseTrigger');

      const props = {
        key,
        header,
        headerClass,
        isActive,
        prefixCls,
        destroyInactivePanel,
        openAnimation: this.state.openAnimation,
        accordion,
        children: child.props.children,
        onItemClick: disabled ? null : this.onClickItem,
        onItemExpand: disabled ? null : this.onItemExpand,
        expandIcon,
        expandIconPosition,
        trigger,
        eventKey: key,
      };

      newChildren.push(cloneElement(child, props));
    });

    return newChildren;
  }

  setActiveKey(activeKey) {
    if (!('activeKey' in this.props)) {
      this.activeKey = activeKey;
      this.setState({ activeKey });
    }
    this.props.onChange(this.props.accordion ? activeKey[0] : activeKey);
  }

  render() {
    const { prefixCls, className, style, accordion } = this.props;
    const collapseClassName = classNames({
      [prefixCls]: true,
      [className]: !!className,
    });
    return (
      <div className={collapseClassName} style={style} role={accordion ? 'tablist' : null}>
        {this.getItems()}
      </div>
    );
  }
}
