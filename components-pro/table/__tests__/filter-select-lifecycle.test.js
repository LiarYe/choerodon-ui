import React, { createRef, useContext } from 'react';
import { act, render, renderHook } from '../../../tests/helpers/test-utils';
import FilterSelect from '../query-bar/FilterSelect';
import DataSet from '../../data-set';
import FormContext from '../../form/FormContext';

describe('FilterSelect subscription lifecycle', () => {
  const createDataSet = () => new DataSet({ fields: [{ name: 'name', type: 'string' }], data: [{}] });
  const listeners = (dataSet, event, handler) => (dataSet.events[event] || []).filter(([fn]) => fn === handler);

  it('does not attach DataSet listeners or a reaction in the constructor', () => {
    const queryDataSet = createDataSet();
    const { result } = renderHook(() => useContext(FormContext));
    const instance = new FilterSelect({ ...FilterSelect.defaultProps, queryDataSet, optionDataSet: new DataSet() }, result.current);
    expect(instance.reaction).toBeUndefined();
    expect(instance.queryDataSet).toBeUndefined();
    expect(listeners(queryDataSet, 'update', instance.handleDataSetUpdate)).toHaveLength(0);
    expect(listeners(queryDataSet, 'reset', instance.handleDataSetReset)).toHaveLength(0);
  });

  it('binds once, switches and removes queryDataSet props, and cleans up on unmount', async () => {
    const first = createDataSet();
    const next = createDataSet();
    const optionDataSet = new DataSet();
    const query = jest.spyOn(optionDataSet, 'query').mockResolvedValue(undefined);
    const onReset = jest.fn();
    const ref = createRef();
    const view = (queryDataSet, className) => <FilterSelect ref={ref} queryDataSet={queryDataSet} optionDataSet={optionDataSet} onReset={onReset} className={className} />;
    const { rerender, unmount } = render(view(first));
    const instance = ref.current;
    const expectListeners = (dataSet, count) => {
      expect(listeners(dataSet, 'update', instance.handleDataSetUpdate)).toHaveLength(count);
      expect(listeners(dataSet, 'reset', instance.handleDataSetReset)).toHaveLength(count);
    };
    try {
      expectListeners(first, 1);
      await act(async () => { first.current.set('name', 'first'); });
      expect(query).toHaveBeenCalledTimes(1);
      expect(instance.getValues()).toEqual(['name']);
      rerender(view(next));
      expectListeners(first, 0);
      expectListeners(next, 1);
      rerender(view(next, 'updated'));
      expectListeners(next, 1);
      query.mockClear();
      await act(async () => {
        first.current.set('name', 'detached');
        first.current.reset();
      });
      expect(query).not.toHaveBeenCalled();
      expect(onReset).not.toHaveBeenCalled();
      await act(async () => {
        next.current.set('name', 'next');
        next.current.reset();
      });
      expect(onReset).toHaveBeenCalledTimes(1);
      rerender(view(undefined, 'updated'));
      expectListeners(next, 0);
      expect(instance.queryDataSet).toBeUndefined();
      rerender(view(first, 'updated'));
      expectListeners(first, 1);
      act(() => {
        instance.setText('pending filter');
        instance.doQuery();
      });
      unmount();
      expectListeners(first, 0);
      expectListeners(next, 0);
      expect(instance.reaction).toBeUndefined();
      expect(instance.queryDataSet).toBeUndefined();
      await Promise.resolve();
      query.mockClear();
      onReset.mockClear();
      first.current.set('name', 'after unmount');
      next.current.reset();
      await new Promise(resolve => { setTimeout(resolve, 600); });
      expect(query).not.toHaveBeenCalled();
      expect(onReset).not.toHaveBeenCalled();
      expect(instance.filterText).toBeUndefined();
    } finally {
      unmount();
      query.mockRestore();
    }
  });
});
