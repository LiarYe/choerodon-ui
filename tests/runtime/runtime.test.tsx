import { useContext, useState, version } from 'react';
import { version as domVersion } from 'react-dom';
import { fireEvent, render, screen } from '../helpers/test-utils';
import getContext from '../../components-shared/context-manager/index';

// The repository's Node typings predate createRequire.
const { createRequire } = jest.requireActual('module') as { createRequire: (filename: string) => NodeRequire };

const root = createRequire(require.resolve('../../package.json'));
const Count = getContext(Symbol('react19-counter'), 0);

function Counter() {
  const initial = useContext(Count);
  const [count, setCount] = useState(initial);
  return <button type="button" onClick={() => setCount(count + 1)}>{count}</button>;
}

const runtimes = ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/client'];

test('loads React 19 and React DOM from the root installation', () => {
  expect(version).toMatch(/^19\./);
  expect(domVersion).toBe(version);
  for (const id of runtimes) {
    expect(jest.requireActual(id)).toBe(jest.requireActual(root.resolve(`./node_modules/${id}`)));
  }
});

test.each([
  __filename,
  require.resolve('@testing-library/react'),
  require.resolve('../../components/avatar'),
  require.resolve('react-dom'),
  require.resolve('react-dom/client'),
])('shares the root React runtime from %s', entry => {
  const caller = createRequire(entry);
  for (const id of runtimes) {
    const expected = root.resolve(`./node_modules/${id}`);
    expect(caller.resolve(id)).toBe(expected);
    expect(caller(id)).toBe(root(expected));
  }
});

test('Picture loads the root observer and shares its React peer', () => {
  const picture = require.resolve('../../components-pro/picture/Picture.tsx');
  const observer = createRequire(picture).resolve('react-intersection-observer');
  expect(observer).toBe(root.resolve('./node_modules/react-intersection-observer'));
  jest.requireActual(picture);
  expect(require.cache[observer]?.exports).toBe(jest.requireActual(observer));
  expect(createRequire(observer)('react')).toBe(root('./node_modules/react'));
});

test('mounts, increments and unmounts a counter', () => {
  const { unmount } = render(<Counter />);
  fireEvent.click(screen.getByRole('button', { name: '0' }));
  expect(screen.getByRole('button', { name: '1' })).toBeInTheDocument();
  unmount();
  expect(screen.queryByRole('button')).toBeNull();
});
