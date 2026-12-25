import React from 'react';
import { observable } from 'mobx';
import DataSet from 'choerodon-ui/dataset';
import { act, render } from '../../../tests/helpers/test-utils';
import TabPane from '../TabPane';
import TabsContext from '../TabsContext';

describe('TabPane DataSet replacement lifecycle', () => {
  it.each([true, false])('removes departed validation without clearing retained failures when active is %s', async active => {
    const createDataSet = () => new DataSet({
      forceValidate: true,
      fields: [{ name: 'name', required: true }],
      data: [{}],
    });
    const first = createDataSet();
    const retained = createDataSet();
    const replacement = createDataSet();
    const validationMap = observable.map();
    const pane = dataSet => (
      <TabsContext.Provider value={{ validationMap, showInvalidTips: true }}>
        <TabPane active={active} eventKey="pane" dataSet={dataSet} />
      </TabsContext.Provider>
    );
    const view = render(pane([first, retained]));
    try {
      await act(async () => {
        await first.validate();
        await retained.validate();
      });
      expect(validationMap.get('pane')).toBe(false);
      view.rerender(pane([replacement, retained]));
      expect(validationMap.get('pane')).toBe(false);
      act(() => { retained.reset(); });
      expect(validationMap.get('pane')).toBe(true);
      await act(async () => { await first.validate(); });
      expect(validationMap.get('pane')).toBe(true);
      await act(async () => { await replacement.validate(); });
      expect(validationMap.get('pane')).toBe(false);
      view.rerender(pane([retained]));
      expect(validationMap.get('pane')).toBe(true);
      await act(async () => { await retained.validate(); });
      expect(validationMap.get('pane')).toBe(false);
      view.rerender(pane(undefined));
      expect(validationMap.get('pane')).toBe(true);
      await act(async () => { await retained.validate(); });
      expect(validationMap.get('pane')).toBe(true);
      view.rerender(pane(replacement));
      await act(async () => { await replacement.validate(); });
      expect(validationMap.get('pane')).toBe(false);
      act(() => { replacement.reset(); });
      expect(validationMap.get('pane')).toBe(true);
    } finally {
      view.unmount();
    }
    await act(async () => {
      await first.validate();
      await retained.validate();
      await replacement.validate();
    });
    expect(validationMap.get('pane')).toBe(true);
  });
});
