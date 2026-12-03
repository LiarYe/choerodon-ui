import { autorun, configure, runInAction } from 'mobx';
import TableStore from '../TableStore';
import ConfigContext from '../../../components/config-provider/ConfigContext';

import { act } from 'react';
import { createRoot } from 'react-dom/client';
import Table from '../Table';
import Column from '../Column';
import ColumnGroup from '../ColumnGroup';
import ColumnFilter from '../tool-bar/ColumnFilter';
import TableContext from '../TableContext';
import mergeCells from '../utils/mergeCells';

it('hides and restores grouped JSX leaves through the menu without changing frozen props', () => {
  const leaves = ['a', 'b', 'c'].map(key => <Column key={key}><span>{key}</span><span dataKey={key} /></Column>);
  const children = <ColumnGroup header="Group">{leaves}</ColumnGroup>;
  const table = Object.assign(Object.create(Table.prototype), {
    isRTL: () => false, forceUpdate: jest.fn(), props: { children }, context: ConfigContext._currentValue,
  });
  const tableStore = new TableStore(table);
  table.tableStore = tableStore;
  const filter = new ColumnFilter({}, { tableStore });
  function check(keys) {
    const columns = table.getTableColumns();
    expect(columns.map(col => col.key)).toEqual(keys);
    expect(filter.getMenu().props.selectedKeys).toEqual(keys);
    if (keys.length) expect(columns[0].props.groupCount).toBe(keys.length);
    const headers = columns.map(col => <span key={col.key} {...col.props} isHeaderCell />);
    expect(() => mergeCells(headers)).not.toThrow();
  }
  function toggle(key, handler) {
    const menu = filter.getMenu();
    menu.props[handler]({ item: menu.props.children.find(item => item.key === key) });
  }
  check(['a', 'b', 'c']);
  toggle('c', 'onDeselect'); check(['a', 'b']);
  toggle('a', 'onDeselect'); check(['b']);
  toggle('b', 'onDeselect'); check([]);
  toggle('c', 'onSelect'); check(['c']);
  toggle('a', 'onSelect'); check(['a', 'c']);
  toggle('b', 'onSelect'); check(['a', 'b', 'c']);
  leaves.forEach(leaf => expect(leaf.props.hidden).toBeUndefined());
  expect(table.forceUpdate).toHaveBeenCalledTimes(6);

  tableStore.updateProps({ columns: [{ dataIndex: 'x', title: 'X' }] }, table);
  const objectColumn = tableStore.originalColumns[0];
  toggle('x', 'onDeselect');
  expect(objectColumn.hidden).toBe(true);
  expect(table.getTableColumns()).toHaveLength(0);
  toggle('x', 'onSelect');
  expect(objectColumn.hidden).toBe(false);
  expect(table.getTableColumns()).toHaveLength(1);
});

it('resolves JSX defaults for standalone and grouped columns and their filter items', () => {
  const cell = <span dataKey="name" />;
  const leaf = <Column width={undefined} hideable={undefined}><span>Name</span>{cell}</Column>;
  const other = <Column width={0} hideable={false} fixed={null} sortable={null}><span>Other</span>{cell}</Column>;
  const tableStore = { originalChildren: leaf, originalColumns: [], jsxColumnHidden: new Map() };
  const table = Object.assign(Object.create(Table.prototype), { tableStore, isRTL: () => false });
  expect(table.getTableColumns()[0].props).toMatchObject(Column.defaultProps);
  tableStore.originalChildren = <ColumnGroup><ColumnGroup>{leaf}{other}</ColumnGroup></ColumnGroup>;
  const [first, second] = table.getTableColumns();
  expect(first.props).toMatchObject(Column.defaultProps);
  expect(first.props.children[1]).toBe(cell);
  expect(second.props).toMatchObject({ width: 0, hideable: false, fixed: null, sortable: null });
  const filter = new ColumnFilter({}, { tableStore });
  const menu = filter.getMenu();
  expect(menu.props.selectedKeys).toEqual(['name']);
  expect(menu.props.children[0].props.value).toBe(leaf.props);
  expect(leaf.props.width).toBeUndefined();
});

it.each([undefined, 'custom'])('renders ColumnGroup with classPrefix %s', classPrefix => {
  const container = document.createElement('div');
  const root = createRoot(container);
  try {
    act(() => root.render(<TableContext.Provider value={{ tableStore: { originalColumns: [] } }}>
      <ColumnGroup classPrefix={classPrefix} />
    </TableContext.Provider>));
    expect(container.querySelector(`.${classPrefix || ColumnGroup.defaultProps.classPrefix}-header`)).not.toBeNull();
  } finally {
    act(() => root.unmount());
  }
});

describe('PerformanceTable customization debounce', () => {
  it('keeps the cold first and second instance saves inside actions with forwarded arguments', () => {
    jest.useFakeTimers();
    configure({ enforceActions: 'always' });
    const warning = jest.spyOn(console, 'warn');
    const save = jest.fn();
    const context = ConfigContext._currentValue;
    const now = jest.spyOn(Date, 'now').mockReturnValue(0);
    const disposers = [];
    try {
      for (let index = 0; index < 2; index += 1) {
        const node = {
          props: { customizedCode: `table-${index}`, customizable: false, columns: [] },
          context: { ...context, getConfig: key => key === 'tableCustomizedSave' ? save : context.getConfig(key) },
          forceUpdate: jest.fn(),
        };
        const store = new TableStore(node);
        runInAction(() => { store.props = { ...node.props, customizable: true }; });
        disposers.push(autorun(() => store.customized));
        const direct = { columns: { direct: { width: 100 } } };
        store.saveCustomized(direct);
        expect(store.customized).toEqual(direct);
        const customized = { columns: { name: { width: 140 + index } } };
        const otherInfo = { columnDataSet: {} };
        store.saveCustomizedDebounce(customized, otherInfo);
        store.saveCustomizedDebounce.flush();
        expect(store.customized).toEqual(customized);
        expect(save).toHaveBeenLastCalledWith(`table-${index}`, store.customized, 'PerformanceTable', otherInfo);
        store.saveCustomizedDebounce({ columns: { timer: { width: 180 } } }, otherInfo);
        now.mockReturnValue((index + 1) * 1000);
        jest.advanceTimersByTime(1000);
        expect(store.customized.columns.timer.width).toBe(180);
        store.saveCustomizedDebounce.cancel();
      }
      expect(save).toHaveBeenCalledTimes(6);
      expect(warning.mock.calls.filter(args => args.join(' ').includes('strict-mode'))).toEqual([]);
    } finally {
      disposers.forEach(dispose => dispose());
      now.mockRestore();
      warning.mockRestore();
      jest.clearAllTimers();
      jest.useRealTimers();
      configure({ enforceActions: 'never' });
    }
  });
});
