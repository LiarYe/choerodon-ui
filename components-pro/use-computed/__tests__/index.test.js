import React from 'react';
import { observable, runInAction } from 'mobx';
import { observer } from 'mobx-react-lite';
import { act, render } from '../../../tests/helpers/test-utils';
import useComputed from '../index';

it('updates observable dependencies and replaces closures when inputs change', () => {
  const state = observable({ value: 2 });
  let renders = 0;
  const View = observer(({ multiplier }) => {
    renders += 1;
    const value = useComputed(() => state.value * multiplier, [multiplier]);
    return <span>{value}</span>;
  });
  const { getByText, rerender, unmount } = render(<View multiplier={3} />);
  expect(getByText('6')).toBeVisible();
  act(() => runInAction(() => { state.value = 4; }));
  expect(getByText('12')).toBeVisible();
  rerender(<View multiplier={5} />);
  expect(getByText('20')).toBeVisible();
  unmount();
  const count = renders;
  runInAction(() => { state.value = 6; });
  expect(renders).toBe(count);
});
