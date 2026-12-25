import React, { createRef } from 'react';
import DataSet from 'choerodon-ui/dataset';
import { act, render, screen } from '../../../tests/helpers/test-utils';
import List from '..';

describe('List DataSet lifecycle', () => {
  it('initializes checked records before the first item render', () => {
    const dataSet = new DataSet({
      checkField: 'checked',
      fields: [{ name: 'checked', type: 'boolean' }],
      data: [{ checked: true }],
    });
    const renderItem = jest.fn(({ record }) => <List.Item>{String(record.isSelected)}</List.Item>);
    render(<List dataSet={dataSet} renderItem={renderItem} />);
    expect(screen.getByText('true')).toBeVisible();
    expect(renderItem.mock.results[0].value.props.children).toBe('true');
  });

  it('defaults omitted listener arguments without falling back for explicit undefined', () => {
    const dataSet = new DataSet();
    const ref = createRef();
    const { unmount } = render(<List ref={ref} dataSet={dataSet} renderItem={() => <List.Item />} />);
    const add = jest.spyOn(dataSet, 'addEventListener');
    const remove = jest.spyOn(dataSet, 'removeEventListener');
    const instance = ref.current;
    try {
      instance.processDataSetListener(false);
      expect(remove).toHaveBeenCalledWith('load', instance.handleDataSetLoad);
      instance.processDataSetListener(true);
      expect(add).toHaveBeenCalledWith('load', instance.handleDataSetLoad);
      add.mockClear();
      remove.mockClear();
      instance.processDataSetListener(false, undefined);
      instance.processDataSetListener(true, undefined);
      expect(remove).not.toHaveBeenCalled();
      expect(add).not.toHaveBeenCalled();
    } finally {
      unmount();
      jest.restoreAllMocks();
    }
  });

  it('moves load listeners and initializes selection on replacement, removal and unmount', () => {
    const createDataSet = () => new DataSet({
      checkField: 'checked',
      fields: [{ name: 'checked', type: 'boolean' }],
      data: [{ checked: true }],
    });
    const first = createDataSet();
    const second = createDataSet();
    const firstAdd = jest.spyOn(first, 'addEventListener');
    const firstRemove = jest.spyOn(first, 'removeEventListener');
    const secondAdd = jest.spyOn(second, 'addEventListener');
    const secondRemove = jest.spyOn(second, 'removeEventListener');
    const ref = createRef();
    const renderItem = () => <List.Item />;
    const element = (dataSet, header) => <List ref={ref} dataSet={dataSet} renderItem={renderItem} header={header} />;
    const { rerender, unmount } = render(element(first));
    const initialize = jest.spyOn(ref.current, 'initDefaultCheckRows');
    const handler = firstAdd.mock.calls.find(([event]) => event === 'load')[1];
    try {
      expect(first.get(0).isSelected).toBe(true);
      rerender(element(second));
      expect(firstRemove).toHaveBeenCalledWith('load', handler);
      expect(secondAdd).toHaveBeenCalledWith('load', handler);
      expect(second.get(0).isSelected).toBe(true);
      initialize.mockClear();
      act(() => { first.loadData([{ checked: true }]); });
      expect(initialize).not.toHaveBeenCalled();
      act(() => { second.loadData([{ checked: true }]); });
      expect(initialize).toHaveBeenCalledTimes(1);
      expect(second.get(0).isSelected).toBe(true);
      secondAdd.mockClear();
      rerender(element(second, 'updated'));
      expect(secondAdd).not.toHaveBeenCalled();
      rerender(element(undefined, 'updated'));
      expect(secondRemove).toHaveBeenCalledWith('load', handler);
      initialize.mockClear();
      act(() => { second.loadData([{ checked: true }]); });
      expect(initialize).not.toHaveBeenCalled();
      rerender(element(first, 'updated'));
      expect(first.get(0).isSelected).toBe(true);
    } finally {
      unmount();
    }
    initialize.mockClear();
    act(() => {
      first.loadData([{ checked: true }]);
      second.loadData([{ checked: true }]);
    });
    expect(initialize).not.toHaveBeenCalled();
    jest.restoreAllMocks();
  });
});
