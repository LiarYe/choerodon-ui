import React, { Component, Key, ReactElement, ReactNode } from 'react';
import { action, observable, makeObservable } from 'mobx';
import { observer } from 'mobx-react';
import Icon from 'choerodon-ui/lib/icon';
import Menu, { Item } from 'choerodon-ui/lib/rc-components/menu/index';
import { Action } from 'choerodon-ui/lib/trigger/enum';
import Dropdown from '../../dropdown/Dropdown';
import TableContext from '../TableContext';
import { Placements } from '../../dropdown/enum';
import Column, { ColumnProps, getJSXColumnProp } from '../Column';
import ColumnGroup from '../ColumnGroup';
import { stopEvent, stopPropagation } from '../../_util/EventManager';
import autobind from '../../_util/autobind';

function handleMenuClick({ domEvent }) {
  domEvent.preventDefault();
}

export interface ColumnFilterProps {
  prefixCls?: string;
  onColumnFilterChange?: (item?: any) => void;
  getPopupContainer?: (triggerNode?: Element) => HTMLElement;
}

@observer
export default class ColumnFilter extends Component<ColumnFilterProps> {
  static displayName = 'ColumnFilter';

  declare context: React.ContextType<typeof TableContext>;

  static get contextType(): typeof TableContext {
    return TableContext;
  }

  hidden;

  menu?: Menu | null;

  constructor(props, context) {
    super(props, context);
    if (!Object.prototype.hasOwnProperty.call(this, 'hidden')) this.hidden = undefined;
    makeObservable(this, {
      hidden: observable,
      setDropDownHidden: action,
      handleMenuSelect: action.bound,
      handleMenuUnSelect: action.bound,
    });
    this.setDropDownHidden(true);
  }

  @autobind
  saveMenu(node) {
    this.menu = node;
  }

  @autobind
  handleHiddenChange(hidden) {
    this.setDropDownHidden(hidden);
  }

  @autobind
  handleKeyDown(e) {
    if (this.menu && this.menu.onKeyDown(e)) {
      stopEvent(e);
    }
  }

  setDropDownHidden(hidden) {
    this.hidden = hidden;
  }

  render() {
    const { prefixCls } = this.props;
    return (
      <div
        className={`${prefixCls}-columns-chooser`}
        onFocus={stopPropagation}
        onMouseDown={stopPropagation}
        tabIndex={-1}
      >
        <Dropdown
          trigger={[Action.click]}
          placement={Placements.bottomRight}
          overlay={this.hidden && !this.menu ? undefined : this.getMenu()}
          hidden={this.hidden}
          onHiddenChange={this.handleHiddenChange}
        >
          <Icon type="view_column" onClick={this.handleKeyDown} style={{ cursor: 'pointer' }} />
        </Dropdown>
      </div>
    );
  }

  setColumnHidden(value: ColumnProps, hidden: boolean) {
    const { tableStore: { node, originalColumns, jsxColumnHidden } } = this.context;
    if (originalColumns && originalColumns.length) {
      value.hidden = hidden;
    } else {
      jsxColumnHidden.set(value, hidden);
    }
    node._cacheCells = null;
    node.forceUpdate();
  }

  handleMenuSelect({ item: { props: { value } } }) {
    this.setColumnHidden(value, false);
  }

  handleMenuUnSelect({ item: { props: { value } } }) {
    this.setColumnHidden(value, true);
  }

  getMenu() {
    const { tableStore: { proPrefixCls, originalChildren, originalColumns } } = this.context;
    const selfPrefixCls = `${proPrefixCls}-columns-chooser`;
    const selectedKeys: Key[] = [];
    const menuColumns: [ColumnProps, ReactNode, Key][] = [];
    if (originalColumns && originalColumns.length) {
      originalColumns.forEach((column: ColumnProps) => {
        const newColumn: ColumnProps = { ...Column.defaultProps, ...column };
        const { hideable, hidden, title, dataIndex, key } = newColumn;
        if (hideable && title) {
          const keys: Key = key || dataIndex!;
          if (!hidden) {
            selectedKeys.push(keys);
          }
          const header = typeof title === 'function' ? title() : title;
          menuColumns.push([column, header, keys]);
        }
      });
    } else if (originalChildren) {
      const { tableStore } = this.context;
      const visit = (column: React.ReactNode) => {
        if (React.isValidElement<ColumnProps>(column)) {
          if ((column.type as typeof ColumnGroup).__PRO_TABLE_COLUMN_GROUP) {
            React.Children.forEach(column.props.children as ReactNode, visit);
            return;
          }
          const columnChildren: any = column.props.children;
          const hideable = getJSXColumnProp(column, 'hideable');
          const hidden = tableStore.jsxColumnHidden.get(column.props) ?? getJSXColumnProp(column, 'hidden');
          if (hideable && columnChildren[0]) {
            const key: Key = columnChildren[1].props.dataKey;
            if (!hidden) {
              selectedKeys.push(key);
            }
            menuColumns.push([column.props, columnChildren[0].props.children, key]);
          }
        }
      };
      React.Children.forEach(originalChildren, visit);
    }

    return (
      <Menu
        ref={this.saveMenu}
        multiple
        defaultActiveFirst
        prefixCls={`${proPrefixCls}-dropdown-menu`}
        className={`${selfPrefixCls}-dropdown-menu`}
        selectedKeys={selectedKeys}
        onSelect={this.handleMenuSelect}
        onDeselect={this.handleMenuUnSelect}
        onClick={handleMenuClick}
      >
        {this.getOptions(menuColumns)}
      </Menu>
    );
  }

  getOptions(columns: [ColumnProps, ReactNode, Key][]): ReactElement<any>[] {
    return columns.map(([column, header, key]) => (
      <Item key={key} value={column}>
        <span>{header}</span>
      </Item>
    ));
  }
}
