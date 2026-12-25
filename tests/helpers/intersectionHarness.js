import { act, render } from './test-utils';

// Exercise the installed observer package; only the browser API is simulated.
export default function intersectionHarness() {
  const original = window.IntersectionObserver;
  const observers = [];
  window.IntersectionObserver = class {
    constructor(callback, options) {
      Object.assign(this, options);
      this.observe = jest.fn();
      this.unobserve = jest.fn();
      this.disconnect = jest.fn();
      this.notify = (target, isIntersecting, height = 0) => act(() => callback([{
        target, isIntersecting, intersectionRatio: Number(isIntersecting), boundingClientRect: { height },
      }]));
      observers.push(this);
    }
  };
  const container = document.createElement('div');
  let view;
  return {
    container, observers,
    render: element => {
      if (view) view.rerender(element);
      else view = render(element, { container });
    },
    cleanup: () => {
      try {
        view?.unmount();
      } finally {
        window.IntersectionObserver = original;
      }
    },
  };
}
