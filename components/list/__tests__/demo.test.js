import demoTest from '../../../tests/helpers/demoTest';

// This package belongs to the documentation site. Preserve its default wrapper
// in the static List demo without loading the third-party scroll implementation.
jest.mock('react-infinite-scroller', () => {
  const React = jest.requireActual('react');
  return function ScrollContainer({ children }) {
    return React.createElement('div', null, children);
  };
}, { virtual: true });

demoTest('list');
