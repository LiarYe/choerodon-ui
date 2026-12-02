import React, { forwardRef, useState } from 'react';
import { fireEvent, render } from '@testing-library/react';

// The Jest setup imports the component before this file's observer mock is installed.
let ReactResizeObserver;
jest.isolateModules(() => {
  jest.doMock('react', () => React);
  ReactResizeObserver = jest.requireActual('choerodon-ui/lib/_util/resizeObserver').default;
});

const mockSubscriptions = new Map();

jest.mock('resize-observer-polyfill', () => class {
  constructor(callback) {
    this.callback = callback;
  }

  observe(target) {
    mockSubscriptions.set(target, this);
  }

  disconnect() {
    mockSubscriptions.forEach((observer, target) => {
      if (observer === this) mockSubscriptions.delete(target);
    });
  }

  notify(target, width, height) {
    this.callback([{ target, borderBoxSize: [{ inlineSize: width, blockSize: height }] }]);
  }
});

beforeEach(() => mockSubscriptions.clear());

it('reports size changes on the same node and resumes observation after being disabled', () => {
  const onResize = jest.fn();
  const view = disabled => (
    <ReactResizeObserver immediately disabled={disabled} onResize={onResize}><div /></ReactResizeObserver>
  );
  const { container, rerender, unmount } = render(view(false));
  const node = container.firstChild;
  const first = mockSubscriptions.get(node);
  expect(onResize.mock.calls).toEqual([[0, 0, node]]);
  first.notify(node, 100, 40);
  first.notify(node, 100, 60);
  first.notify(node, 100, 60);
  expect(onResize.mock.calls.slice(1)).toEqual([[100, 40, node], [100, 60, node]]);

  onResize.mockClear();
  rerender(view(true));
  expect(container.firstChild).toBe(node);
  expect(mockSubscriptions.size).toBe(0);
  first.notify(node, 120, 60);
  expect(onResize).not.toHaveBeenCalled();

  rerender(view(false));
  expect(container.firstChild).toBe(node);
  const resumed = mockSubscriptions.get(node);
  resumed.notify(node, 120, 60);
  expect(onResize.mock.calls).toEqual([[0, 0, node], [120, 60, node]]);

  unmount();
  expect(mockSubscriptions.size).toBe(0);
  resumed.notify(node, 160, 60);
  expect(onResize).toHaveBeenCalledTimes(2);
});

it('runs the original callback ref cleanup on replacement and unmount without sending null', () => {
  const cleanupFirst = jest.fn();
  const cleanupSecond = jest.fn();
  const ref = jest.fn().mockReturnValueOnce(cleanupFirst).mockReturnValueOnce(cleanupSecond);
  const view = key => <ReactResizeObserver><div key={key} ref={ref} /></ReactResizeObserver>;
  const { container, rerender, unmount } = render(view('first'));
  const first = container.firstChild;
  expect(ref.mock.calls).toEqual([[first]]);
  expect(Array.from(mockSubscriptions.keys())).toEqual([first]);

  rerender(view('second'));
  const second = container.firstChild;
  expect(second).not.toBe(first);
  expect(ref.mock.calls).toEqual([[first], [second]]);
  expect(cleanupFirst).toHaveBeenCalledTimes(1);
  expect(cleanupSecond).not.toHaveBeenCalled();
  expect(Array.from(mockSubscriptions.keys())).toEqual([second]);

  unmount();
  expect(ref.mock.calls).toEqual([[first], [second]]);
  expect(cleanupFirst).toHaveBeenCalledTimes(1);
  expect(cleanupSecond).toHaveBeenCalledTimes(1);
  expect(mockSubscriptions.size).toBe(0);
});

const RefHost = ({ ref }) => <div ref={ref} />;
const Opaque = () => <div />;
class Instance extends React.Component {
  host = React.createRef();

  render() { return <div ref={this.host} />; }
}

it.each([RefHost, React.memo(RefHost)])('observes the DOM exposed via props.ref', Child => {
  const ref = React.createRef();
  const { container } = render(<ReactResizeObserver><Child ref={ref} /></ReactResizeObserver>);
  expect(ref.current).toBe(container.firstChild);
  expect(Array.from(mockSubscriptions.keys())).toEqual([ref.current]);
});

it.each([Opaque, React.memo(Opaque), Instance, React.memo(Instance)])('does not observe an unexposed host or class instance', Child => {
  render(<ReactResizeObserver><Child /></ReactResizeObserver>);
  expect(mockSubscriptions.size).toBe(0);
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
  const { container, getByRole, unmount } = render(
    <ReactResizeObserver immediately onResize={onResize}>
      <Child ref={ref} />
    </ReactResizeObserver>,
  );
  const first = getByRole('button', { name: 'original' });
  expect(container.firstChild).toBe(first);
  expect(ref.current).toBe(first);
  expect(Array.from(mockSubscriptions.keys())).toEqual([first]);

  fireEvent.click(first);
  const second = getByRole('button', { name: 'replacement' });
  expect(second).not.toBe(first);
  expect(container.firstChild).toBe(second);
  expect(ref.current).toBe(second);
  expect(Array.from(mockSubscriptions.keys())).toEqual([second]);
  expect(onResize.mock.calls).toEqual([[0, 0, first], [0, 0, second]]);

  unmount();
  expect(ref.current).toBeNull();
  expect(mockSubscriptions.size).toBe(0);
});
