import React, { useCallback } from 'react';
import { observable, runInAction } from 'mobx';
import DataSet from 'choerodon-ui/dataset';
import { act, render } from '../../../tests/helpers/test-utils';
import TabPane from '../TabPane';
import TabsContext from '../TabsContext';

jest.mock('react', () => {
  const react = jest.requireActual('react');
  return { ...react, useCallback: jest.fn(react.useCallback) };
});

describe('TabPane validation event lifecycle', () => {
  it.each([true, false])('preserves other panes when disabling tips with a shared validationMap and active is %s', async active => {
    const createDataSet = () => new DataSet({ forceValidate: true, fields: [{ name: 'name', required: true }], data: [{}] });
    const first = createDataSet();
    const second = createDataSet();
    const validationMap = observable.map();
    const pane = showInvalidTips => (
      <div>
        <TabsContext.Provider value={{ validationMap, showInvalidTips }}>
          <TabPane active={active} eventKey="first" dataSet={first} />
        </TabsContext.Provider>
        <TabsContext.Provider value={{ validationMap, showInvalidTips: true }}>
          <TabPane active eventKey="second" dataSet={second} />
        </TabsContext.Provider>
      </div>
    );
    const view = render(pane(true));
    try {
      await act(async () => {
        await first.validate();
        await second.validate();
      });
      expect(Array.from(validationMap.entries())).toEqual([['first', false], ['second', false]]);
      view.rerender(pane(false));
      expect(Array.from(validationMap.entries())).toEqual([['second', false]]);
      await act(async () => { await first.validate(); });
      expect(Array.from(validationMap.entries())).toEqual([['second', false]]);
      act(() => { second.reset(); });
      expect(Array.from(validationMap.entries())).toEqual([['second', true]]);
      view.rerender(pane(true));
      act(() => { first.reset(); });
      expect(validationMap.get('first')).toBe(true);
      expect(validationMap.get('second')).toBe(true);
    } finally {
      view.unmount();
    }
  });

  it.each(['pane', undefined])('only removes its own entry for reports with tips disabled and eventKey %s', eventKey => {
    const validationMap = observable.map();
    useCallback.mockClear();
    let view;
    try {
      view = render(
        <TabsContext.Provider value={{ validationMap, showInvalidTips: false }}>
          <TabPane active eventKey={eventKey} />
        </TabsContext.Provider>,
      );
      const handleValidationReport = useCallback.mock.results[0].value;
      runInAction(() => {
        validationMap.set('pane', false);
        validationMap.set('other-invalid', false);
        validationMap.set('other-valid', true);
      });
      act(() => { handleValidationReport({ showInvalid: true, component: {} }); });
      expect(validationMap.has('pane')).toBe(eventKey === undefined);
      expect(validationMap.get('other-invalid')).toBe(false);
      expect(validationMap.get('other-valid')).toBe(true);
    } finally {
      useCallback.mockClear();
      if (view) view.unmount();
    }
  });

  it.each([true, false])('clears disabled tips and does not restore stale failures when active is %s', async active => {
    const createDataSet = () => new DataSet({ forceValidate: true, fields: [{ name: 'name', required: true }], data: [{}] });
    const first = createDataSet();
    const second = createDataSet();
    const validationMap = observable.map();
    const pane = (showInvalidTips, dataSet = [first, second]) => (
      <TabsContext.Provider value={{ validationMap, showInvalidTips }}>
        <TabPane active={active} eventKey="pane" dataSet={dataSet} />
      </TabsContext.Provider>
    );
    const view = render(pane(true));
    try {
      await act(async () => {
        await first.validate();
        await second.validate();
      });
      expect(validationMap.get('pane')).toBe(false);
      view.rerender(pane(false));
      expect(validationMap.size).toBe(0);
      await act(async () => { await first.validate(); });
      expect(validationMap.size).toBe(0);
      view.rerender(pane(false, [second]));
      expect(validationMap.size).toBe(0);
      view.rerender(pane(true));
      act(() => { first.reset(); });
      expect(validationMap.get('pane')).toBe(true);
      await act(async () => { await second.validate(); });
      expect(validationMap.get('pane')).toBe(false);
    } finally {
      view.unmount();
    }
  });

  it.each(['reset', 'recordReset', 'remove'])('reports %s to the current eventKey and validationMap', async event => {
    const dataSet = new DataSet({ forceValidate: true, fields: [{ name: 'name', required: true }], data: [{}] });
    const oldMap = observable.map();
    const validationMap = observable.map();
    const pane = (eventKey, map) => (
      <TabsContext.Provider value={{ validationMap: map, showInvalidTips: true }}>
        <TabPane active eventKey={eventKey} dataSet={dataSet} />
      </TabsContext.Provider>
    );
    const view = render(pane('old', oldMap));
    try {
      await act(async () => { await dataSet.validate(); });
      expect(oldMap.get('old')).toBe(false);
      view.rerender(pane('current', validationMap));
      await act(async () => { await dataSet.validate(); });
      expect(validationMap.get('current')).toBe(false);
      act(() => {
        if (event === 'reset') dataSet.reset();
        else if (event === 'recordReset') dataSet.get(0).reset();
        else dataSet.remove(dataSet.get(0));
      });
      expect(validationMap.get('current')).toBe(true);
      expect(validationMap.has('old')).toBe(false);
      expect(oldMap.get('old')).toBe(false);
    } finally {
      view.unmount();
    }
  });

  it('uses a replacement validationMap with the same eventKey and detaches on unmount', async () => {
    const dataSet = new DataSet({ forceValidate: true, fields: [{ name: 'name', required: true }], data: [{}] });
    const oldMap = observable.map();
    const validationMap = observable.map();
    const pane = map => (
      <TabsContext.Provider value={{ validationMap: map, showInvalidTips: true }}>
        <TabPane active eventKey="same" dataSet={dataSet} />
      </TabsContext.Provider>
    );
    const view = render(pane(oldMap));
    try {
      await act(async () => { await dataSet.validate(); });
      view.rerender(pane(validationMap));
      await act(async () => { await dataSet.validate(); });
      expect(validationMap.get('same')).toBe(false);
      act(() => { dataSet.reset(); });
      expect(validationMap.get('same')).toBe(true);
      expect(oldMap.get('same')).toBe(false);
    } finally {
      view.unmount();
    }
    await act(async () => { await dataSet.validate(); });
    expect(validationMap.get('same')).toBe(true);
  });
});
