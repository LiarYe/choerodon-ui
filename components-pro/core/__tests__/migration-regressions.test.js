import React, { createRef, useContext } from 'react';
import { autorun, isObservableProp, observable, runInAction } from 'mobx';
import { observer } from 'mobx-react';
import { act, render, renderHook, screen } from '../../../tests/helpers/test-utils';
import Mentions from '../../mentions';
import TextArea from '../../text-area/TextArea';
import Cascader from '../../cascader';
import PerformanceTable from '../../performance-table/Table';
import ConfigProvider from '../../../components/config-provider/ConfigProvider';
import ConfigContext from '../../../components/config-provider/ConfigContext';

describe('migration regressions', () => {
  it('mounts Mentions on the public observed TextArea and updates the controlled input', () => {
    expect(Object.getPrototypeOf(Mentions.prototype)).toBe(TextArea.prototype);
    const ref = createRef();
    const { rerender } = render(<Mentions ref={ref} value="@first" />);
    expect(isObservableProp(ref.current, 'measuring')).toBe(true);
    expect(isObservableProp(ref.current, 'resized')).toBe(true);
    expect(screen.getByRole('textbox')).toHaveValue('@first');
    rerender(<Mentions ref={ref} value="@second" rows={3} disabled />);
    const editor = screen.getByRole('textbox');
    expect(editor).toHaveValue('@second');
    expect(editor).toHaveAttribute('rows', '3');
    expect(editor).toBeDisabled();
  });

  it('caches frozen Cascader options without writing parent fields into caller data', () => {
    const child = Object.freeze({ value: 'child', meaning: 'Child' });
    const root = Object.freeze({ value: 'root', meaning: 'Root', children: Object.freeze([child]) });
    const options = Object.freeze([root]);
    const ref = createRef();
    const { rerender, unmount } = render(<Cascader ref={ref} options={options} />);
    const instance = ref.current;
    const first = instance.options;
    expect(first).toBe(instance.options);
    expect(first.get(1).get('parentValue')).toBe('root');
    expect(root).not.toHaveProperty('parentValue');
    expect(child).not.toHaveProperty('parentValue');
    rerender(<Cascader ref={ref} options={options} disabled />);
    expect(instance.options).toBe(first);
    const next = [{ value: 'next', meaning: 'Next' }];
    rerender(<Cascader ref={ref} options={next} disabled />);
    expect(instance.options).not.toBe(first);
    expect(instance.options.get(0).get('value')).toBe('next');
    rerender(<Cascader ref={ref} options={next} disabled multiple />);
    expect(instance.options.selection).toBe('multiple');
    unmount();
    expect(instance.checkValueReaction).toBeUndefined();
  });

  it('invalidates Cascader options for observable tree updates and field mapping changes', () => {
    const options = observable([{ value: 'root', meaning: 'Root' }]);
    const ref = createRef();
    const { rerender } = render(<Cascader ref={ref} options={options} />);
    const first = ref.current.options;
    act(() => runInAction(() => { options[0].meaning = 'Changed'; }));
    expect(ref.current.options).not.toBe(first);
    expect(ref.current.options.get(0).get('meaning')).toBe('Changed');
    rerender(<Cascader ref={ref} textField="label" options={[{ value: 'next', label: 'Label' }]} />);
    expect(ref.current.options.get(0).get('label')).toBe('Label');
  });

  it('syncs non-column props, removed props and context-only changes in PerformanceTable', () => {
    const { result: { current: context } } = renderHook(() => useContext(ConfigContext));
    const ref = createRef();
    const empty = [];
    const table = (props = {}, value = context) => (
      <ConfigContext.Provider value={value}>
        <PerformanceTable ref={ref} data={empty} columns={empty} queryBar={false} {...props} />
      </ConfigContext.Provider>
    );
    const { rerender } = render(table());
    const instance = ref.current;
    const store = instance.tableStore;
    const values = [];
    const dispose = autorun(() => values.push([store.columnTitleEditable, store.columnDraggable, store.autoHeight, store.proPrefixCls]));
    try {
      rerender(table({ columnTitleEditable: true, columnDraggable: true, autoHeight: true, height: 420, classPrefix: 'next-table' }));
      expect(store.props).toBe(instance.props);
      expect(store.columnTitleEditable).toBe(true);
      expect(store.columnDraggable).toBe(true);
      expect(store.autoHeight).toBe(true);
      expect(store.prefixCls).toBe('next-table');
      rerender(table());
      expect(store.props).not.toHaveProperty('columnDraggable');
      const nextContext = {
        ...context,
        getProPrefixCls: suffix => 'next-' + suffix,
        getConfig: key => key === 'performanceTableColumnTitleEditable' ? true : context.getConfig(key),
      };
      rerender(table({}, nextContext));
      expect(store.context).toBe(nextContext);
      expect(store.proPrefixCls).toBe('next-table');
      expect(store.columnTitleEditable).toBe(true);
      expect(values.at(-1)[3]).toBe('next-table');
    } finally {
      dispose();
    }
  });

  it('updates ConfigProvider overrides and falls back to changing parent config when removed', () => {
    const Consumer = observer(() => {
      const context = useContext(ConfigContext);
      return <span>{context.getProPrefixCls('table')}:{String(context.getConfig('performanceTableColumnHideable'))}</span>;
    });
    const provider = (child, parent = { proPrefixCls: 'parent', performanceTableColumnHideable: true }) => (
      <ConfigProvider {...parent}><ConfigProvider {...child}><Consumer /></ConfigProvider></ConfigProvider>
    );
    const { rerender } = render(provider({ proPrefixCls: 'child', performanceTableColumnHideable: false }));
    expect(screen.getByText('child-table:false')).toBeVisible();
    rerender(provider({ proPrefixCls: 'updated' }));
    expect(screen.getByText('updated-table:true')).toBeVisible();
    rerender(provider({}));
    expect(screen.getByText('parent-table:true')).toBeVisible();
    rerender(provider({}, { proPrefixCls: 'new-parent', performanceTableColumnHideable: false }));
    expect(screen.getByText('new-parent-table:false')).toBeVisible();
  });
});
