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
