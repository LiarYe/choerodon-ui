const ResizeObserver = require('resize-observer-polyfill');

// jsdom does not provide the native API used by the virtual list.
global.ResizeObserver = ResizeObserver;
