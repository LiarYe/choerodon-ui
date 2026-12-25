import defaults from 'choerodon-ui/lib/configure/default';
import configure from 'choerodon-ui/dataset/configure';
import ResizeObserver from 'resize-observer-polyfill';

configure(defaults);

/* eslint-disable global-require */
if (typeof window !== 'undefined') {
  global.window.resizeTo = (width, height) => {
    global.window.innerWidth = width || global.window.innerWidth;
    global.window.innerHeight = height || global.window.innerHeight;
    global.window.dispatchEvent(new Event('resize'));
  };
  global.window.scrollTo = () => {};
  global.ResizeObserver = ResizeObserver;
}

// jsdom does not expose the constructor used by responsive layout components.
if (typeof global.MediaQueryListEvent === 'undefined') {
  global.MediaQueryListEvent = class MediaQueryListEvent extends Event {
    constructor(type, init = {}) {
      super(type);
      this.matches = Boolean(init.matches);
      this.media = init.media || '';
    }
  };
}

if (typeof global.IntersectionObserver === 'undefined') {
  global.IntersectionObserver = class IntersectionObserver {
    constructor(callback) {
      this.callback = callback;
    }

    observe() {}

    unobserve() {}

    disconnect() {}
  };
}

if (typeof Range !== 'undefined') {
  Range.prototype.getBoundingClientRect ||= () => ({
    top: 0, right: 0, bottom: 0, left: 0, width: 0, height: 0, x: 0, y: 0,
  });
  Range.prototype.getClientRects ||= () => [];
}

// The built-in requestAnimationFrame and cancelAnimationFrame not working with jest.runFakeTimes()
// https://github.com/facebook/jest/issues/5147
global.requestAnimationFrame = cb => setTimeout(cb, 0);
global.cancelAnimationFrame = cb => clearTimeout(cb, 0);

global.IS_REACT_ACT_ENVIRONMENT = true;

if (typeof HTMLCanvasElement !== 'undefined') {
  HTMLCanvasElement.prototype.getContext = function getContext() {
    return { measureText: text => ({ width: String(text).length * 8 }) };
  };
}
