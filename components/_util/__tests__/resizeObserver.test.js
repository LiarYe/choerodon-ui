import React, { forwardRef, useState } from 'react';
import ResizeObserver from 'resize-observer-polyfill';
import { act, cleanup, fireEvent, render, screen } from '../../../tests/helpers/test-utils';

jest.mock('resize-observer-polyfill', () => jest.fn());

let ReactResizeObserver;
jest.isolateModules(() => {
  jest.doMock('react', () => React);
  ReactResizeObserver = jest.requireActual('../resizeObserver').default;
});

let container;
let view;
let subscriptions;

function update(element) {
  if (view) view.rerender(element);
  else view = render(element, { container });
}

function emit(target, width, height, borderBoxSize) {
  act(() => {
    subscriptions.get(target)([{ target, contentRect: { width, height }, borderBoxSize }]);
  });
}

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  view = undefined;
  subscriptions = new Map();
  ResizeObserver.mockImplementation(notify => ({
    observe: target => { subscriptions.set(target, notify); },
    unobserve: target => { subscriptions.delete(target); },
    disconnect: () => {
      subscriptions.forEach((callback, target) => {
        if (callback === notify) subscriptions.delete(target);
      });
    },
  }));
});

afterEach(() => {
  cleanup();
  container.remove();
  jest.restoreAllMocks();
});

it('preserves the native child object ref and re-observes a same-size replacement without a wrapper', () => {
  const ref = React.createRef();
  const onResize = jest.fn();
  const view = key => (
    <ReactResizeObserver boxSize="contentBox" onResize={onResize}>
      <div key={key} ref={ref} />
    </ReactResizeObserver>
  );

  update(view('first'));
  const first = ref.current;
  expect(first).toBeInstanceOf(HTMLDivElement);
  expect(container.firstChild).toBe(first);
  expect(Array.from(subscriptions.keys())).toEqual([first]);
  emit(first, 80, 40);
  emit(first, 80, 40);
  expect(onResize.mock.calls).toEqual([[80, 40, first]]);

  update(view('second'));
  const second = ref.current;
  expect(second).not.toBe(first);
  expect(container.firstChild).toBe(second);
  expect(Array.from(subscriptions.keys())).toEqual([second]);
  emit(second, 80, 40);
  expect(onResize.mock.calls).toEqual([[80, 40, first], [80, 40, second]]);
});

it('uses the explicit target, pauses while disabled and releases the target on null or unmount', () => {
  const target = document.createElement('section');
  const second = document.createElement('aside');
  const onResize = jest.fn();
  const Child = () => <p>untouched child</p>;
  const view = (element, disabled = false) => (
    <ReactResizeObserver getTarget={() => element} disabled={disabled} onResize={onResize}>
      <Child />
    </ReactResizeObserver>
  );

  update(view(null));
  expect(container.innerHTML).toBe('<p>untouched child</p>');
  expect(subscriptions.size).toBe(0);
  update(view(target, true));
  expect(subscriptions.size).toBe(0);
  update(view(target));
  expect(Array.from(subscriptions.keys())).toEqual([target]);
  update(view(second, true));
  expect(subscriptions.size).toBe(0);
  update(view(second));
  expect(Array.from(subscriptions.keys())).toEqual([second]);
  update(view(null));
  expect(subscriptions.size).toBe(0);
  update(view(target));
  expect(Array.from(subscriptions.keys())).toEqual([target]);
  update(null);
  expect(subscriptions.size).toBe(0);
  expect(onResize).not.toHaveBeenCalled();
});

it('reports offset dimensions immediately when observation starts', () => {
  jest.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(93);
  jest.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(27);
  const onResize = jest.fn();
  const view = title => (
    <ReactResizeObserver immediately onResize={onResize}>
      <div title={title} />
    </ReactResizeObserver>
  );

  update(view('before'));
  const target = container.firstChild;
  expect(onResize.mock.calls).toEqual([[93, 27, target]]);
  update(view('after'));
  expect(onResize.mock.calls).toEqual([[93, 27, target]]);
});

it('uses and rounds border box sizes, falling back to the bounding rectangle', () => {
  const onResize = jest.fn();
  update(<ReactResizeObserver onResize={onResize}><div /></ReactResizeObserver>);
  const target = container.firstChild;
  jest.spyOn(target, 'getBoundingClientRect').mockReturnValue({ width: 29.6, height: 39.4 });

  emit(target, 10, 20, [{ inlineSize: 19.6, blockSize: 29.4 }]);
  emit(target, 10, 20);
  expect(onResize.mock.calls).toEqual([[20, 29, target], [30, 39, target]]);
});

it.each([
  ['width', 10.4, 25.6, 15.6, 25.6, 16, 26],
  ['height', 15.6, 20.4, 15.6, 25.6, 16, 26],
])('uses rounded content dimensions and only notifies on %s changes', (
  resizeProp, ignoredWidth, ignoredHeight, width, height, roundedWidth, roundedHeight,
) => {
  const onResize = jest.fn();
  update(
    <ReactResizeObserver boxSize="contentBox" resizeProp={resizeProp} onResize={onResize}>
      <div />
    </ReactResizeObserver>,
  );
  const target = container.firstChild;
  const border = [{ inlineSize: 90, blockSize: 100 }];
  emit(target, 10.2, 20.2, border);
  emit(target, ignoredWidth, ignoredHeight, border);
  expect(onResize.mock.calls).toEqual([[10, 20, target]]);
  emit(target, width, height, border);
  expect(onResize.mock.calls).toEqual([[10, 20, target], [roundedWidth, roundedHeight, target]]);
});

function notify(callback, target, width, height) {
  act(() => callback([{ target, borderBoxSize: [{ inlineSize: width, blockSize: height }] }]));
}

it('reports size changes on the same node and resumes observation after being disabled', () => {
  const onResize = jest.fn();
  const view = disabled => (
    <ReactResizeObserver immediately disabled={disabled} onResize={onResize}><div /></ReactResizeObserver>
  );
  const { container: host, rerender, unmount } = render(view(false));
  const node = host.firstChild;
  const firstObserver = subscriptions.get(node);
  expect(onResize.mock.calls).toEqual([[0, 0, node]]);
  notify(firstObserver, node, 100, 40);
  notify(firstObserver, node, 100, 60);
  notify(firstObserver, node, 100, 60);
  expect(onResize.mock.calls.slice(1)).toEqual([[100, 40, node], [100, 60, node]]);

  onResize.mockClear();
  rerender(view(true));
  expect(host.firstChild).toBe(node);
  expect(subscriptions.size).toBe(0);
  notify(firstObserver, node, 120, 60);
  expect(onResize).not.toHaveBeenCalled();

  rerender(view(false));
  expect(host.firstChild).toBe(node);
  const resumed = subscriptions.get(node);
  notify(resumed, node, 120, 60);
  expect(onResize.mock.calls).toEqual([[0, 0, node], [120, 60, node]]);

  unmount();
  expect(subscriptions.size).toBe(0);
  notify(resumed, node, 160, 60);
  expect(onResize).toHaveBeenCalledTimes(2);
});

it('runs the original callback ref cleanup on replacement and unmount without sending null', () => {
  const cleanupFirst = jest.fn();
  const cleanupSecond = jest.fn();
  const ref = jest.fn().mockReturnValueOnce(cleanupFirst).mockReturnValueOnce(cleanupSecond);
  const view = key => <ReactResizeObserver><div key={key} ref={ref} /></ReactResizeObserver>;
  const { container: host, rerender, unmount } = render(view('first'));
  const first = host.firstChild;
  expect(ref.mock.calls).toEqual([[first]]);
  expect(Array.from(subscriptions.keys())).toEqual([first]);

  rerender(view('second'));
  const second = host.firstChild;
  expect(second).not.toBe(first);
  expect(ref.mock.calls).toEqual([[first], [second]]);
  expect(cleanupFirst).toHaveBeenCalledTimes(1);
  expect(cleanupSecond).not.toHaveBeenCalled();
  expect(Array.from(subscriptions.keys())).toEqual([second]);

  unmount();
  expect(ref.mock.calls).toEqual([[first], [second]]);
  expect(cleanupFirst).toHaveBeenCalledTimes(1);
  expect(cleanupSecond).toHaveBeenCalledTimes(1);
  expect(subscriptions.size).toBe(0);
});

const RefHost = ({ ref }) => <div ref={ref} />;
const Opaque = () => <div />;
class Instance extends React.Component {
  host = React.createRef();

  render() { return <div ref={this.host} />; }
}

it.each([RefHost, React.memo(RefHost)])('observes the DOM exposed via props.ref', Child => {
  const ref = React.createRef();
  const { container: host } = render(<ReactResizeObserver><Child ref={ref} /></ReactResizeObserver>);
  expect(ref.current).toBe(host.firstChild);
  expect(Array.from(subscriptions.keys())).toEqual([ref.current]);
});

it.each([Opaque, React.memo(Opaque), Instance, React.memo(Instance)])('does not observe an unexposed host or class instance', Child => {
  render(<ReactResizeObserver><Child /></ReactResizeObserver>);
  expect(subscriptions.size).toBe(0);
});

it('re-observes a same-size DOM replacement triggered only by forwardRef child state', () => {
  const Child = forwardRef(function Child(_, ref) {
    const [swapped, setSwapped] = useState(false);
    return (
      <button key={String(swapped)} ref={ref} type="button" onClick={() => setSwapped(true)}>
        {swapped ? 'replacement' : 'original'}
      </button>
    );
  });
  const ref = React.createRef();
  const onResize = jest.fn();
  const { container: host, unmount } = render(
    <ReactResizeObserver immediately onResize={onResize}>
      <Child ref={ref} />
    </ReactResizeObserver>,
  );
  const first = screen.getByRole('button', { name: 'original' });
  expect(host.firstChild).toBe(first);
  expect(ref.current).toBe(first);
  expect(Array.from(subscriptions.keys())).toEqual([first]);

  fireEvent.click(first);
  const second = screen.getByRole('button', { name: 'replacement' });
  expect(second).not.toBe(first);
  expect(host.firstChild).toBe(second);
  expect(ref.current).toBe(second);
  expect(Array.from(subscriptions.keys())).toEqual([second]);
  expect(onResize.mock.calls).toEqual([[0, 0, first], [0, 0, second]]);

  unmount();
  expect(ref.current).toBeNull();
  expect(subscriptions.size).toBe(0);
});
