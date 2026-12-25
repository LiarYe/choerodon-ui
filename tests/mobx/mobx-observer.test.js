import React from 'react';
import { observable, onBecomeUnobserved, runInAction } from 'mobx';
import { observer } from 'mobx-react';
import { observer as liteObserver } from 'mobx-react-lite';
import useComputed from '../../components-pro/use-computed';
import { act, render, screen } from '../helpers/test-utils';

it('updates directly observed text when the observable changes', () => {
  const label = observable.box('before');
  const Label = observer(() => <span>{label.get()}</span>);

  render(<Label />);
  expect(screen.getByText('before')).toBeInTheDocument();

  act(() => runInAction(() => label.set('after')));
  expect(screen.getByText('after')).toBeInTheDocument();
});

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
  const { rerender, unmount } = render(<Label multiplier={3} />);
  try {
    expect(screen.getByText('6')).toBeInTheDocument();
    act(() => runInAction(() => value.set(4)));
    expect(screen.getByText('12')).toBeInTheDocument();
    rerender(<Label multiplier={5} />);
    expect(screen.getByText('20')).toBeInTheDocument();
    released.mockClear();
  } finally {
    unmount();
    dispose();
  }
  expect(released).toHaveBeenCalledTimes(1);
  const count = renders;
  act(() => runInAction(() => value.set(6)));
  expect(renders).toBe(count);
});
