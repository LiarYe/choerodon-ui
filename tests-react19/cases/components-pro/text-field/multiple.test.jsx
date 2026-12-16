import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import DataSet from 'choerodon-ui/pro/lib/data-set';
import TextField from 'choerodon-ui/pro/lib/text-field';

const events = require('css-animation/lib/Event');

describe('TextField multiple', () => {
  const previous = global.IS_REACT_ACT_ENVIRONMENT;
  const originalEvents = events.endEvents.slice();
  let container;
  let root;

  beforeEach(() => {
    global.IS_REACT_ACT_ENVIRONMENT = true;
    jest.useFakeTimers();
    events.endEvents.splice(0, events.endEvents.length, 'animationend');
    container = document.body.appendChild(document.createElement('div'));
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    events.endEvents.splice(0, events.endEvents.length, ...originalEvents);
    jest.useRealTimers();
    global.IS_REACT_ACT_ENVIRONMENT = previous;
  });

  it.each([true, false])('removes the tag at animation end (DataSet: %s)', async bound => {
    const dataSet = new DataSet({
      fields: [{ name: 'user', type: 'string', multiple: ',', required: true }],
      data: [{ user: 'wu,li' }],
    });
    const props = bound ? { dataSet, name: 'user' } : { multiple: true, defaultValue: ['wu', 'li'] };
    await act(async () => { root.render(<TextField {...props} />); });
    await act(async () => { container.querySelector('input:not([type="hidden"])').focus(); });
    const tags = container.querySelectorAll('li[class*="-multiple-block"]');
    expect(tags).toHaveLength(2);
    act(() => { tags[1].lastElementChild.click(); });
    act(() => { jest.advanceTimersByTime(30); });
    expect(tags[1].className).toContain('zoom-leave-active');
    await act(async () => {
      tags[1].dispatchEvent(new Event('animationend', { bubbles: true }));
      expect(tags[1].isConnected).toBe(false);
    });
    expect(container.textContent).toContain('wu');
    if (bound) expect(dataSet.current.get('user')).toEqual(['wu']);
  });
});
