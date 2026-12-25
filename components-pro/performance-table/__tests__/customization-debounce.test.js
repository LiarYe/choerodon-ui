import React, { createRef, useContext } from 'react';
import { act, render, renderHook } from '../../../tests/helpers/test-utils';
import { configure, runInAction } from 'mobx';
import PerformanceTable from '../Table';
import ConfigContext from '../../../components/config-provider/ConfigContext';

describe('PerformanceTable customization debounce', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    configure({ enforceActions: 'always' });
  });
  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
    configure({ enforceActions: 'never' });
  });

  it('cancels a pending save on unmount without updating or saving later', () => {
    const save = jest.fn();
    const { result: { current: context } } = renderHook(() => useContext(ConfigContext));
    const value = { ...context, getConfig: key => key === 'tableCustomizedSave' ? save : context.getConfig(key) };
    const ref = createRef();
    const { unmount } = render(<ConfigContext.Provider value={value}><PerformanceTable ref={ref} columns={[]} data={[]} queryBar={false} width={500} height={300} virtualized={false} customizedCode="unmount" customizable={false} /></ConfigContext.Provider>);
    const store = ref.current.tableStore;
    act(() => jest.runOnlyPendingTimers());
    expect(jest.getTimerCount()).toBe(0);
    act(() => runInAction(() => { store.props = { ...store.props, customizable: true }; }));
    store.saveCustomizedDebounce({ columns: { name: { width: 150 } } });
    const cancel = jest.spyOn(store.saveCustomizedDebounce, 'cancel');
    expect(save).not.toHaveBeenCalled();
    unmount();
    const update = jest.spyOn(store.node, 'forceUpdate');
    expect(save).not.toHaveBeenCalled();
    expect(cancel).toHaveBeenCalledTimes(1);
    store.saveCustomizedDebounce.flush();
    act(() => jest.runOnlyPendingTimers());
    expect(jest.getTimerCount()).toBe(0);
    expect(save).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
    cancel.mockRestore();
    update.mockRestore();
  });
});
