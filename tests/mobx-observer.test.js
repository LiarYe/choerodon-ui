import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { observable, onBecomeUnobserved, runInAction } from 'mobx';
import { observer } from 'mobx-react';
import { observer as liteObserver } from 'mobx-react-lite';
import useComputed from '../components-pro/use-computed';

it.each([['mobx-react', observer], ['mobx-react-lite', liteObserver]])('%s updates computed DOM text, replaces closures and releases the subscription on unmount', (_, observe) => {
  expect(React.version).toMatch(/^19\./);
  const value = observable.box(2);
  let renders = 0;
  const released = jest.fn();
  const dispose = onBecomeUnobserved(value, released);
  const Label = observe(({ multiplier }) => {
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
    released.mockClear();
  } finally {
    act(() => root.unmount());
    dispose();
  }
  expect(released).toHaveBeenCalledTimes(1);
  const count = renders;
  act(() => runInAction(() => value.set(6)));
  expect(renders).toBe(count);
});
