import React from 'react';
import { renderToString } from 'react-dom/server';
import Avatar from '../components/avatar';

it('server-renders an Avatar using root React 19 without a browser', () => {
  expect(typeof window).toBe('undefined');
  expect(React.version).toMatch(/^19\./);
  const html = renderToString(<Avatar shape="square" src="/avatar.png" alt="Profile" />);
  expect(html).toContain('avatar-square');
  expect(html).toContain('<img');
  expect(html).toContain('alt="Profile"');
});
