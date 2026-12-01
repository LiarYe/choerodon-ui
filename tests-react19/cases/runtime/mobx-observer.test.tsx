import { act, render } from '@testing-library/react';
import { observable, runInAction } from 'mobx';
import { observer } from 'mobx-react';

it('updates observer DOM text when its observable changes', () => {
  const label = observable.box('before');
  const Label = observer(() => <span>{label.get()}</span>);
  const { container } = render(<Label />);
  expect(container.textContent).toBe('before');
  act(() => { runInAction(() => { label.set('after'); }); });
  expect(container.textContent).toBe('after');
});
