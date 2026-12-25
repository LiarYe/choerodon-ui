import React from 'react';
import Picture from '../Picture';
import intersectionHarness from '../../../tests/helpers/intersectionHarness';
import { act } from '../../../tests/helpers/test-utils';

jest.mock('../../icon', () => () => null);
jest.mock('../../spin', () => () => null);
jest.mock('../../modal/preview', () => jest.fn());

it('loads a lazy Picture only after entering view and releases the observer after load', () => {
  const { container, observers, render, cleanup } = intersectionHarness();
  const image = document.createElement('img');
  const preload = jest.spyOn(window, 'Image').mockImplementation(() => image);
  try {
    const ref = React.createRef();
    render(<Picture ref={ref} lazy src="/lazy.png" />);
    expect(ref.current.getImage()).toBeNull();
    const observer = observers[observers.length - 1];
    const target = container.firstChild;
    expect(observer.observe).toHaveBeenCalledWith(target);
    observer.notify(target, false);
    expect(preload).not.toHaveBeenCalled();
    observer.notify(target, true);
    expect(image.getAttribute('src')).toBe('/lazy.png');
    act(() => { image.dispatchEvent(new Event('load')); });
    const displayed = container.querySelector('img');
    expect(displayed.getAttribute('src')).toBe('/lazy.png');
    expect(ref.current.getImage()).toBe(displayed);
    expect(observer.unobserve).toHaveBeenCalledWith(target);
  } finally {
    cleanup();
    preload.mockRestore();
  }
});
