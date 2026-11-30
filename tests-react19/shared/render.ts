import { ReactElement, version } from 'react';
import { version as domVersion } from 'react-dom';

declare const EXPECTED_REACT_MAJOR: number | undefined;
const major = typeof EXPECTED_REACT_MAJOR === 'undefined' ? 19 : EXPECTED_REACT_MAJOR;
export const legacy = major === 16;

beforeAll(() => {
  if (parseInt(version, 10) !== major || parseInt(domVersion, 10) !== major) {
    throw new Error(`Expected React and ReactDOM ${major}, loaded React ${version} and ReactDOM ${domVersion}`);
  }
});

const mounted = new Set<() => void>();
afterEach(() => mounted.forEach(unmount => unmount()));

function renderLegacy(tree: ReactElement) {
  const dom = jest.requireActual('react-dom');
  const { act } = jest.requireActual('react-dom/test-utils');
  const container = document.body.appendChild(document.createElement('div'));
  const rerender = (next: ReactElement) => act(() => { dom.render(next, container); });
  const unmount = () => {
    act(() => { dom.unmountComponentAtNode(container); });
    container.remove();
    mounted.delete(unmount);
  };
  mounted.add(unmount);
  rerender(tree);
  return { container, rerender, unmount };
}

export const render: typeof renderLegacy = legacy ? renderLegacy : jest.requireActual('@testing-library/react').render;
