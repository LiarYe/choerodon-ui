import { act } from 'react';
import client from 'react-dom/client';
import Tooltip from 'choerodon-ui/pro/lib/tooltip/Tooltip';
import { TooltipManager } from 'choerodon-ui/shared';
import { show, hide } from 'choerodon-ui/pro/lib/tooltip/singleton';

let createRoot;
beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  jest.useFakeTimers();
  createRoot = jest.spyOn(client, 'createRoot');
});
afterEach(() => {
  createRoot.mock.results.forEach(({ value }) => act(() => value.unmount()));
  createRoot.mockRestore();
  TooltipManager.root.remove();
  delete TooltipManager.root;
  jest.useRealTimers();
});

const tick = ms => act(() => { jest.advanceTimersByTime(ms); });

test('first show immediately followed by hide shares one committed mount and never appears', async () => {
  let requests;
  act(() => { requests = [show(document.body, { title: 'first' }, 10), hide(50)]; });
  const [open, close] = await Promise.all(requests);
  expect(createRoot).toHaveBeenCalledTimes(1);
  expect(open).toBe(close);
  tick(10);
  expect(document.body.textContent).not.toContain('first');
  tick(40);
  expect(close.isRunning).toBe(false);
  expect(document.body.textContent).not.toContain('first');
});

test('leaving the popup before the deferred enter runs still hides it', async () => {
  let request;
  act(() => { request = show(document.body, { title: 'hover me' }); });
  await request;
  tick(100);
  const visiblePopup = () => document.querySelector('.c7n-pro-tooltip-popup:not([hidden])');
  const popup = visiblePopup();
  expect(popup.textContent).toContain('hover me');
  act(() => {
    popup.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    popup.dispatchEvent(new MouseEvent('mouseout', { bubbles: true }));
  });
  tick(99);
  expect(visiblePopup()).toBe(popup);
  tick(1);
  tick(1000); // Finish the leave transition.
  expect(visiblePopup()).toBeNull();
});

test('successive shows keep only the last target and the returned task can cancel hide', async () => {
  const target = document.body.appendChild(document.createElement('button'));
  const render = jest.spyOn(Tooltip.prototype, 'render');
  let requests;
  act(() => {
    requests = [show(document.body, { title: 'obsolete' }, 10), show(target, { title: 'latest' }, 50)];
  });
  const [first, last] = await Promise.all(requests);
  expect(createRoot).toHaveBeenCalledTimes(1);
  expect(first).toBe(last);
  tick(10);
  expect(document.body.textContent).not.toContain('obsolete');
  expect(document.body.textContent).not.toContain('latest');
  tick(40);
  expect(document.body.textContent).toContain('latest');
  const tooltip = render.mock.instances[0];
  render.mockRestore();
  expect(tooltip.props.getRootDomNode()).toBe(target);
  const close = await hide();
  expect(close).toBe(last);
  close.cancel();
  tick(200);
  expect(tooltip.props.hidden).toBe(false);
  target.remove();
});
