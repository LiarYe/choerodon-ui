import React, { cloneElement, Component } from 'react';
import ResizeObserver from 'resize-observer-polyfill';
import scrollIntoView from 'dom-scroll-into-view';
import List from '@rc-component/virtual-list';
import useMergedRef from '../../_util/useMergedRef';
import SubMenu from './SubMenu';
import { getWidth, menuAllProps, setStyle } from './util';

const canUseDOM = !!(
  typeof window !== 'undefined' &&
  window.document &&
  window.document.createElement
);

const MENUITEM_OVERFLOWED_CLASSNAME = 'menuitem-overflowed';

// Fix ssr
if (canUseDOM) {
  require('mutationobserver-shim');
}

function createVirtualHolder(getTag, holderRef) {
  return React.forwardRef(function VirtualHolder(props, ref) {
    const Tag = getTag();
    return <Tag {...props} ref={useMergedRef(holderRef, ref)} />;
  });
}

// List.Item replaces its child's ref. Keep the menu instance ref on the original
// element and pass the measurement ref through mini-store as an ordinary prop.
const VirtualRow = React.forwardRef(function VirtualRow({ item }, ref) {
  return cloneElement(item, { virtualRowRef: ref });
});

const getVirtualKey = item => item.key == null ? item.props.eventKey : item.key;

export default class DOMWrap extends Component {
  static defaultProps = {
    tag: 'div',
    className: '',
  };

  state = {
    lastVisibleIndex: undefined,
    measuredItemHeight: undefined,
  };

  holderRef = React.createRef();

  VirtualHolder = createVirtualHolder(() => {
    const { tag } = this.props;
    return tag;
  }, this.holderRef);

  getScrollContainer = () => this.holderRef.current;

  getLayoutRoot = () => {
    const holder = this.getScrollContainer();
    const { virtual } = this.props;
    return holder && virtual ? holder.parentElement : holder;
  };

  getItemsRoot = () => {
    const holder = this.getScrollContainer();
    const { virtual } = this.props;
    return holder && virtual ? holder.querySelector('.rc-virtual-list-holder-inner') : holder;
  };

  setVirtualListRef = node => {
    // 虚拟列表
    this.virtualList = node;
  };

  scrollTo = config => {
    if (this.virtualList && this.virtualList.scrollTo) {
      this.virtualList.scrollTo(config);
    }
  };

  scrollToKey = key => {
    const { children, virtual } = this.props;
    if (this.scrollFrame != null) cancelAnimationFrame(this.scrollFrame);
    const scrollItemIntoView = () => {
      this.scrollFrame = null;
      const menu = this.getScrollContainer();
      const item = menu && [].slice.call(menu.querySelectorAll('[data-menu-key]'))
        .find(node => node.getAttribute('data-menu-key') === key);
      if (item && menu) {
        scrollIntoView(item, menu, { onlyScrollIfNeeded: true });
      }
    };
    if (!virtual) {
      scrollItemIntoView();
      return;
    }
    const menuChildren = this.renderChildren(children);
    const containsKey = item => {
      if (!React.isValidElement(item)) {
        return false;
      }
      if (item.props.eventKey === key || item.key === key) {
        return true;
      }
      let found = false;
      React.Children.forEach(item.props.children, child => {
        if (!found && containsKey(child)) {
          found = true;
        }
      });
      return found;
    };
    const index = menuChildren.findIndex(containsKey);
    if (index !== -1) {
      this.scrollTo({ index, align: 'auto' });
      this.scrollFrame = requestAnimationFrame(scrollItemIntoView);
    }
  };

  componentDidMount() {
    this.setChildrenWidthAndResize();
    if (this.props.level === 1 && this.props.mode === 'horizontal') {
      const menuUl = this.getItemsRoot();
      if (!menuUl) {
        return;
      }
      this.resizeObserver = new ResizeObserver(entries => {
        entries.forEach(this.setChildrenWidthAndResize);
      });

      [].slice
        .call(menuUl.children)
        .concat(this.getLayoutRoot())
        .forEach(el => {
          this.resizeObserver.observe(el);
        });

      if (typeof MutationObserver !== 'undefined') {
        this.mutationObserver = new MutationObserver(() => {
          this.resizeObserver.disconnect();
          [].slice
            .call(menuUl.children)
            .concat(this.getLayoutRoot())
            .forEach(el => {
              this.resizeObserver.observe(el);
            });
          this.setChildrenWidthAndResize();
        });
        this.mutationObserver.observe(menuUl, {
          attributes: false,
          childList: true,
          subTree: false,
        });
      }
    }
    if (this.props.virtual) {
      this.measureItemHeight();
    }
  }

  componentDidUpdate() {
    if (this.props.virtual && !this.state.measuredItemHeight) {
      this.measureItemHeight();
    }
  }

  componentWillUnmount() {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }
    if (this.mutationObserver) {
      this.mutationObserver.disconnect();
    }
    if (this.scrollFrame != null) cancelAnimationFrame(this.scrollFrame);
    if (this.measureFrame != null) cancelAnimationFrame(this.measureFrame);
    this.measureFrame = null;
    this.scrollFrame = null;
  }

  // 动态测量菜单项实际高度
  measureItemHeight = () => {
    if (this.measureFrame != null) return;
    this.measureFrame = requestAnimationFrame(() => {
      this.measureFrame = null;
      const menuUl = this.getItemsRoot();
      if (!menuUl) return;
      const { prefixCls } = this.props;
      const firstItem = menuUl.querySelector(`li.${prefixCls}-item`);
      if (firstItem) {
        const { offsetHeight } = firstItem;
        if (offsetHeight > 0 && offsetHeight !== this.state.measuredItemHeight) {
          this.setState({ measuredItemHeight: offsetHeight });
        }
      }
    });
  };

  // get all valid menuItem nodes
  getMenuItemNodes = () => {
    const { prefixCls } = this.props;
    const ul = this.getItemsRoot();
    if (!ul) {
      return [];
    }

    // filter out all overflowed indicator placeholder
    return [].slice.call(ul.children).filter(node => {
      return node.className.split(' ').indexOf(`${prefixCls}-overflowed-submenu`) < 0;
    });
  };

  getOverflowedSubMenuItem = (keyPrefix, overflowedItems, renderPlaceholder) => {
    const { overflowedIndicator, level, mode, prefixCls, theme, style: propStyle } = this.props;
    if (level !== 1 || mode !== 'horizontal') {
      return null;
    }
    // put all the overflowed item inside a submenu
    // with a title of overflow indicator ('...')
    const copy = this.props.children[0];
    const { children: throwAway, title, eventKey, ...rest } = copy.props;

    let style = { ...propStyle };
    // Children.map prefixes business keys with '.'; keep both internal row types separate.
    const key = `${renderPlaceholder ? 'overflow-placeholder' : 'overflow-indicator'}:${keyPrefix}`;

    if (overflowedItems.length === 0 && renderPlaceholder !== true) {
      style = {
        ...style,
        display: 'none',
      };
    } else if (renderPlaceholder) {
      style = {
        ...style,
        visibility: 'hidden',
        // prevent from taking normal dom space
        position: 'absolute',
      };
    }

    const popupClassName = theme ? `${prefixCls}-${theme}` : '';
    const props = {};
    menuAllProps.forEach(k => {
      if (rest[k] !== undefined) {
        props[k] = rest[k];
      }
    });

    return (
      <SubMenu
        title={overflowedIndicator}
        className={`${prefixCls}-overflowed-submenu`}
        data-overflow-placeholder={renderPlaceholder || undefined}
        popupClassName={popupClassName}
        {...props}
        key={key}
        eventKey={`${keyPrefix}-overflowed-indicator`}
        disabled={false}
        style={style}
      >
        {overflowedItems}
      </SubMenu>
    );
  };

  // memorize rendered menuSize
  setChildrenWidthAndResize = () => {
    if (this.props.mode !== 'horizontal') {
      return;
    }
    const ul = this.getItemsRoot();

    if (!ul) {
      return;
    }

    const ulChildrenNodes = ul.children;

    if (!ulChildrenNodes || ulChildrenNodes.length === 0) {
      return;
    }

    const lastOverflowedIndicatorPlaceholder = ulChildrenNodes[ulChildrenNodes.length - 1];
    // A partial virtual window may end before the measurement placeholder.
    if (!lastOverflowedIndicatorPlaceholder.hasAttribute('data-overflow-placeholder')) {
      return;
    }

    // need last overflowed indicator for calculating length;
    setStyle(lastOverflowedIndicatorPlaceholder, 'display', 'inline-block');

    const menuItemNodes = this.getMenuItemNodes();

    // reset display attribute for all hidden elements caused by overflow to calculate updated width
    // and then reset to original state after width calculation

    const overflowedItems = menuItemNodes.filter(
      c => c.className.split(' ').indexOf(MENUITEM_OVERFLOWED_CLASSNAME) >= 0,
    );

    overflowedItems.forEach(c => {
      setStyle(c, 'display', 'inline-block');
    });

    this.menuItemSizes = menuItemNodes.map(c => getWidth(c));

    overflowedItems.forEach(c => {
      setStyle(c, 'display', 'none');
    });
    this.overflowedIndicatorWidth = getWidth(lastOverflowedIndicatorPlaceholder);
    this.originalTotalWidth = this.menuItemSizes.reduce((acc, cur) => acc + cur, 0);
    this.handleResize();
    // prevent the overflowed indicator from taking space;
    setStyle(lastOverflowedIndicatorPlaceholder, 'display', 'none');
  };

  resizeObserver = null;
  mutationObserver = null;

  // original scroll size of the list
  originalTotalWidth = 0;

  // copy of overflowed items
  overflowedItems = [];

  // cache item of the original items (so we can track the size and order)
  menuItemSizes = [];

  handleResize = () => {
    if (this.props.mode !== 'horizontal') {
      return;
    }

    const ul = this.getItemsRoot();
    if (!ul) {
      return;
    }
    const width = getWidth(this.getLayoutRoot());

    this.overflowedItems = [];
    let currentSumWidth = 0;

    // index for last visible child in horizontal mode
    let lastVisibleIndex = undefined;

    if (this.originalTotalWidth > width) {
      lastVisibleIndex = -1;

      this.menuItemSizes.forEach(liWidth => {
        currentSumWidth += liWidth;
        if (currentSumWidth + this.overflowedIndicatorWidth <= width) {
          lastVisibleIndex++;
        }
      });
    }

    this.setState({ lastVisibleIndex });
  };

  renderHorizontalChildren(children) {
    const { lastVisibleIndex } = this.state;
    const { className, prefixCls } = this.props;
    const hasOverflow = lastVisibleIndex !== undefined && className.indexOf(`${prefixCls}-root`) !== -1;
    const items = [];
    children.forEach((childNode, index) => {
      let item = childNode;
      let overflowed = this.getOverflowedSubMenuItem(childNode.props.eventKey, []);
      if (hasOverflow) {
        if (index > lastVisibleIndex) {
          item = cloneElement(
            childNode,
            // 这里修改 eventKey 是为了防止隐藏状态下还会触发 openkeys 事件
            {
              style: { display: 'none' },
              eventKey: `${childNode.props.eventKey}-hidden`,
              className: `${childNode.className} ${MENUITEM_OVERFLOWED_CLASSNAME}`,
            },
          );
        }
        if (index === lastVisibleIndex + 1) {
          this.overflowedItems = children.slice(index).map(c => {
            return cloneElement(
              c,
              // children[index].key will become '.$key' in clone by default,
              // we have to overwrite with the correct key explicitly
              { key: c.props.eventKey, mode: 'vertical-left' },
            );
          });
          overflowed = this.getOverflowedSubMenuItem(childNode.props.eventKey, this.overflowedItems);
        }
      }
      items.push(overflowed, item);
      if (index === children.length - 1) {
        // need a placeholder for calculating overflowed indicator width
        items.push(this.getOverflowedSubMenuItem(childNode.props.eventKey, [], true));
      }
    });
    return items;
  }

  renderChildren(children) {
    const { mode, virtual } = this.props;
    const items = mode === 'horizontal' ? this.renderHorizontalChildren(children || []) : children;
    return virtual ? (items || []).filter(React.isValidElement) : items;
  }

  render() {
    const {
      hiddenClassName,
      hidden,
      prefixCls,
      overflowedIndicator,
      mode,
      level,
      tag: Tag,
      children,
      theme,
      virtual,
      ...rest
    } = this.props;

    if (hidden) {
      rest.className += ` ${hiddenClassName}`;
    }

    // virtual height/itemHeight 暂用默认值
    if (virtual) {
      const itemHeight = this.state.measuredItemHeight || 28;
      return (
        <List
          ref={this.setVirtualListRef}
          component={this.VirtualHolder}
          data={this.renderChildren(children)}
          itemKey={getVirtualKey}
          height={234}
          itemHeight={itemHeight}
          fullHeight={false}
          virtual
          {...rest}
        >
          {item => <VirtualRow item={item} />}
        </List>
      );
    }

    return <Tag {...rest} ref={this.holderRef}>{this.renderChildren(children)}</Tag>;
  }
}
