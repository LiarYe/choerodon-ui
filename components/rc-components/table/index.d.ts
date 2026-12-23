import { Component, FunctionComponent, ReactNode } from 'react';
import { ColumnProps, TableProps as BaseTableProps } from '../../table/interface';

type SharedTableProps = 'prefixCls' | 'className' | 'style' | 'bodyStyle' | 'scroll' | 'components' |
  'columns' | 'rowKey' | 'rowClassName' | 'onRow' | 'onHeaderRow' | 'showHeader' | 'useFixedHeader' |
  'resizable' | 'expandIconAsCell' | 'expandIconColumnIndex' | 'expandedRowRender' | 'defaultExpandAllRows' |
  'defaultExpandedRowKeys' | 'expandedRowKeys' | 'childrenColumnName' | 'onExpand' | 'onExpandedRowsChange' |
  'title' | 'footer';

export interface TableProps<Row> extends Pick<BaseTableProps<Row>, SharedTableProps> {
  data?: Row[];
  emptyText?: ReactNode | (() => ReactNode);
  children?: ReactNode;
}

type ColumnGroupProps<Row> = Omit<ColumnProps<Row>, 'children'> & { children?: ReactNode };

export const Column: FunctionComponent<ColumnProps<never>>;
export class ColumnGroup extends Component<ColumnGroupProps<never>> {
  static isTableColumnGroup: true;
}

export default class Table<Row = unknown> extends Component<TableProps<Row>> {
  static Column: typeof Column;
  static ColumnGroup: typeof ColumnGroup;
  tableContent?: HTMLDivElement | null;
}
