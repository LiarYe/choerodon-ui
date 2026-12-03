import Polyfill from 'resize-observer-polyfill';

// The polyfill implements the DOM observer API but also augments lib.dom in its declarations.
const ResizeObserverImpl: new (callback: ResizeObserverCallback) => ResizeObserver = Polyfill;
export default ResizeObserverImpl;
