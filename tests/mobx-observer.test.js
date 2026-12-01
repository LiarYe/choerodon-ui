import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { observable, runInAction } from 'mobx';
import { observer } from 'mobx-react';
import useComputed from '../components-pro/use-computed';

it('updates observer DOM text, replaces computed closures and disposes on unmount', () => {
  expect(React.version).toMatch(/^19\./);
  const value = observable.box(2);
  let renders = 0;
  const Label = observer(({ multiplier }) => {
    renders += 1;
    return <span>{useComputed(() => value.get() * multiplier, [multiplier])}</span>;
  });
  const container = document.createElement('div');
  const root = createRoot(container);
  try {
    act(() => root.render(<Label multiplier={3} />));
    expect(container.textContent).toBe('6');
    act(() => runInAction(() => value.set(4)));
    expect(container.textContent).toBe('12');
    act(() => root.render(<Label multiplier={5} />));
    expect(container.textContent).toBe('20');
  } finally {
    act(() => root.unmount());
  }
  const count = renders;
  act(() => runInAction(() => value.set(6)));
  expect(renders).toBe(count);
});
