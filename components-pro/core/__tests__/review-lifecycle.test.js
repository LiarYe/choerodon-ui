import React, { createRef, useContext } from 'react';
import { runInAction } from 'mobx';
import { act, fireEvent, render, renderHook, screen } from '../../../tests/helpers/test-utils';
import TextField from '../../text-field';
import Cascader from '../../cascader';
import DataSet from '../../data-set';
import TableDynamicFilterBar from '../../table/query-bar/TableDynamicFilterBar';
import FormContext from '../../form/FormContext';

describe('review lifecycle regressions', () => {
  it('updates rendered prefixes for context, suffix and removed custom props in the same update', () => {
    const { result: { current: context } } = renderHook(() => useContext(FormContext));
    const withPrefix = (prefix, props) => (
      <FormContext.Provider value={{ ...context, getProPrefixCls: (suffix, custom) => custom || prefix + '-' + suffix }}>
        <TextField suffixCls="field" {...props} />
      </FormContext.Provider>
    );
    const { rerender } = render(withPrefix('first'));
    expect(screen.getByRole('textbox')).toHaveClass('first-field');
    rerender(withPrefix('second'));
    expect(screen.getByRole('textbox')).toHaveClass('second-field');
    rerender(withPrefix('second', { prefixCls: 'custom' }));
    expect(screen.getByRole('textbox')).toHaveClass('custom');
    rerender(withPrefix('third'));
    expect(screen.getByRole('textbox')).toHaveClass('third-field');
    expect(screen.getByRole('textbox')).not.toHaveClass('custom');
    rerender(withPrefix('third', { suffixCls: 'changed' }));
    expect(screen.getByRole('textbox')).toHaveClass('third-changed');
  });

  it('runs mounted debounced search but cancels pending remote and local search on unmount', async () => {
    jest.useFakeTimers();
    const ref = createRef();
    const { container, unmount } = render(<Cascader ref={ref} searchable searchMatcher="name" />);
    const instance = ref.current;
    const remote = jest.spyOn(instance, 'searchRemote').mockImplementation(() => {});
    const local = jest.spyOn(instance, 'handleSearch');
    try {
      const editor = [...container.querySelectorAll('input')].at(-1);
      fireEvent.change(editor, { target: { value: 'first' } });
      await act(async () => { jest.advanceTimersByTime(600); });
      expect(remote).toHaveBeenCalledWith('first');
      expect(local).toHaveBeenCalledWith('first');
      remote.mockClear();
      local.mockClear();
      fireEvent.change(editor, { target: { value: 'pending' } });
      unmount();
      await act(async () => { jest.advanceTimersByTime(600); });
      expect(remote).not.toHaveBeenCalled();
      expect(local).not.toHaveBeenCalled();
      expect(instance.checkValueReaction).toBeUndefined();
    } finally {
      unmount();
      jest.restoreAllMocks();
      jest.useRealTimers();
    }
  });

  it.each([false, true])('removes filter listeners and disposes autorun when visible=%s', visible => {
    const add = jest.spyOn(document, 'addEventListener');
    const remove = jest.spyOn(document, 'removeEventListener');
    const ref = createRef();
    const { unmount } = render(<TableDynamicFilterBar ref={ref} dataSet={new DataSet()} queryFields={[]} fuzzyQueryOnly />);
    const instance = ref.current;
    const handler = instance.handleEmitFilterCancel;
    try {
      act(() => runInAction(() => { instance.visible = true; }));
      expect(add).toHaveBeenCalledWith('mousedown', handler);
      expect(add).toHaveBeenCalledWith('keydown', handler);
      act(() => runInAction(() => { instance.visible = visible; }));
      unmount();
      expect(remove).toHaveBeenCalledWith('mousedown', handler);
      expect(remove).toHaveBeenCalledWith('keydown', handler);
      expect(instance.filterVisibleDisposer).toBeUndefined();
      add.mockClear();
      remove.mockClear();
      act(() => runInAction(() => { instance.visible = !visible; }));
      act(() => runInAction(() => { instance.visible = visible; }));
      expect(add.mock.calls.filter(call => call[1] === handler)).toHaveLength(0);
      expect(remove.mock.calls.filter(call => call[1] === handler)).toHaveLength(0);
    } finally {
      unmount();
      jest.restoreAllMocks();
    }
  });
});
