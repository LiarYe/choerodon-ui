import { createRef, memo, Ref } from 'react';
import { render } from '@testing-library/react';
import TriggerChild from '../../../../components/trigger/TriggerChild';

import Button from '../../../../components-pro/button/Button';
import Trigger from '../../../../components/trigger/Trigger';

test.each([Button, memo(Button), memo(memo(Button))])('resolves button and link hosts without changing the Pro Button instance ref', Child => {
  const trigger = createRef<Trigger>();
  const cleanup = jest.fn();
  const original = jest.fn((_instance: Button | null) => cleanup);
  const replacement = createRef<Button>();
  const view = (ref: typeof original | typeof replacement, href?: string) => (
    <Trigger ref={trigger}><Child ref={ref} href={href}>action</Child></Trigger>
  );
  const { container, getByRole, rerender, unmount } = render(view(original));
  const button = getByRole('button');
  const instance = original.mock.calls[0][0]!;
  expect(instance).toBeInstanceOf(Button);
  expect(container.firstElementChild).toBe(button);
  expect(trigger.current?.getRootDomNode()).toBe(button);
  rerender(view(original, '#target'));
  const link = getByRole('link');
  expect(container.firstElementChild).toBe(link);
  expect(trigger.current?.getRootDomNode()).toBe(link);
  expect(original).toHaveBeenCalledTimes(1);
  rerender(view(replacement, '#target'));
  expect(cleanup).toHaveBeenCalledTimes(1);
  expect(replacement.current).toBe(instance);
  instance.focus();
  expect(document.activeElement).toBe(link);
  unmount();
  expect(replacement.current).toBeNull();
  expect(instance.getHostNode()).toBeNull();
});

const RefButton = ({ ref }: { ref?: Ref<HTMLButtonElement> }) => <button type="button" ref={ref} />;
const Opaque = () => <button type="button" />;

test.each([RefButton, memo(RefButton)])('resolves the DOM forwarded via props.ref', Child => {
  const trigger = createRef<Trigger>();
  const ref = createRef<HTMLButtonElement>();
  const { getByRole } = render(<Trigger ref={trigger}><Child ref={ref} /></Trigger>);
  expect(ref.current).toBe(getByRole('button'));
  expect(trigger.current!.getRootDomNode()).toBe(ref.current);
});

test.each([Opaque, memo(Opaque)])('does not infer a host for a child that ignores ref', Child => {
  const trigger = createRef<Trigger>();
  render(<Trigger ref={trigger}><Child /></Trigger>);
  expect(trigger.current!.getRootDomNode()).toBeNull();
});

test('keeps host registration stable and updates both refs on replacement and unmount', () => {
  const register = jest.fn<void, [() => Element | Text | null, boolean]>();
  const cleanup = jest.fn();
  const original = jest.fn(() => cleanup);
  const replacement = createRef<HTMLButtonElement>();
  const child = (ref: typeof original | typeof replacement, key = 'first') => (
    <TriggerChild register={register}><button key={key} ref={ref} type="button" /></TriggerChild>
  );
  const { getByRole, rerender, unmount } = render(child(original));
  const button = getByRole('button');
  const [[read]] = register.mock.calls;
  expect(register).toHaveBeenCalledWith(read, true);
  expect(read()).toBe(button);
  expect(original).toHaveBeenCalledWith(button);

  rerender(child(original));
  expect(register).toHaveBeenCalledTimes(1);
  expect(cleanup).not.toHaveBeenCalled();

  rerender(child(replacement));
  expect(cleanup).toHaveBeenCalledTimes(1);
  expect(original).toHaveBeenCalledTimes(1);
  expect(register).toHaveBeenNthCalledWith(2, read, false);
  expect(register).toHaveBeenNthCalledWith(3, read, true);
  expect(read()).toBe(button);
  expect(replacement.current).toBe(button);

  rerender(child(replacement, 'second'));
  const nextButton = getByRole('button');
  expect(nextButton).not.toBe(button);
  expect(read()).toBe(nextButton);
  expect(replacement.current).toBe(nextButton);

  unmount();
  expect(register).toHaveBeenLastCalledWith(read, false);
  expect(read()).toBeNull();
  expect(replacement.current).toBeNull();
});
