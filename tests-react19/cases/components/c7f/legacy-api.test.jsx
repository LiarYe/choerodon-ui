import React, { StrictMode, createRef } from 'react';
import { fireEvent, waitFor } from '@testing-library/react';
import Dropdown from 'choerodon-ui/lib/rc-components/dropdown';
import TreeSelect from 'choerodon-ui/lib/rc-components/tree-select';
import Select from 'choerodon-ui/lib/rc-components/select';
import { Menus, SingleMenu } from 'choerodon-ui/lib/rc-components/cascader';
import TimeColumn from 'choerodon-ui/lib/rc-components/time-picker/Select';
import Rate from 'choerodon-ui/lib/rate';
import Slider from 'choerodon-ui/lib/slider';
import Steps, { Step } from 'choerodon-ui/lib/rc-components/steps';
import { render } from '../../../shared/render';

// Only the no-flex layout takes StepGroup's delayed measurement path.
jest.mock('choerodon-ui/lib/rc-components/steps/utils', () => ({
  ...jest.requireActual('choerodon-ui/lib/rc-components/steps/utils'), isFlexSupported: () => false,
}));

it('measures the steps root in the no-flex layout', async () => {
  const view = render(<StrictMode><Steps><Step title="one" /><Step title="two" /></Steps></StrictMode>);
  const group = view.container.querySelector('.rc-steps');
  Object.defineProperty(group, 'offsetWidth', { value: 35 });
  await waitFor(() => expect(group.firstElementChild.style.marginRight).toBe('-37px'));
});

it('removes both document drag listeners on slider unmount and registers one pair on remount', () => {
  const end = jest.fn();
  const add = jest.spyOn(document, 'addEventListener');
  const remove = jest.spyOn(document, 'removeEventListener');
  try {
    for (let mount = 0; mount < 2; mount += 1) {
      const view = render(<StrictMode><Slider onAfterChange={end} tooltipVisible={false} /></StrictMode>);
      const handle = view.getByRole('slider');
      // jsdom reports a zero-width slider, so give it a real range before dragging.
      handle.parentElement.getBoundingClientRect = () => ({ left: 0, width: 100, right: 100, top: 0, height: 10, bottom: 10 });
      // Exclude the handle's non-drag mouseup listener, registered during mount.
      add.mockClear();
      fireEvent.mouseDown(handle, { button: 0, clientX: 50 });
      const listeners = ['mousemove', 'mouseup'].map(type => {
        const calls = add.mock.calls.filter(([event]) => event === type);
        expect(calls).toHaveLength(1);
        return calls[0];
      });
      remove.mockClear();
      view.unmount();
      listeners.forEach(([type, fn]) => {
        expect(remove.mock.calls.some(([event, handler]) => event === type && handler === fn)).toBe(true);
      });
      fireEvent.mouseUp(document);
      expect(end).not.toHaveBeenCalled();
    }
  } finally {
    remove.mockRestore();
    add.mockRestore();
  }
});

it('matches the visible dropdown to its clicked trigger', async () => {
  const ref = createRef();
  const view = render(<Dropdown ref={ref} trigger={['click']} overlay={<div>overlay</div>}><button type="button">open</button></Dropdown>);
  const button = view.getByText('open');
  Object.defineProperty(button, 'offsetWidth', { value: 120 });
  fireEvent.click(button);
  await waitFor(() => expect(parseFloat(ref.current.getPopupDomNode().style.minWidth)).toBeGreaterThan(0));
});

it('measures the tree select trigger on update', () => {
  const ref = createRef();
  const view = render(<TreeSelect ref={ref} />);
  const trigger = ref.current.trigger;
  Object.defineProperty(trigger.trigger.getRootDomNode(), 'offsetWidth', { value: 127 });
  view.rerender(<TreeSelect ref={ref} placeholder="choose" />);
  expect(trigger.state.dropdownWidth).toBe(127);
});

it.each([['Select', Select], ['TreeSelect', TreeSelect]])('%s removes its explicitly allocated container', (_, Component) => {
  const ref = createRef();
  const view = render(<StrictMode><Component ref={ref} /></StrictMode>);
  const container = ref.current.getDropdownContainer();
  expect(container.parentNode).toBe(document.body);
  view.unmount();
  expect(container.isConnected).toBe(false);
});

it.each([['columns', Menus], ['single', SingleMenu]])('scrolls to the active cascader item on reopening (%s)', (_, Menu) => {
  const fields = { value: 'value', children: 'children', label: 'label' };
  const props = { options: [{ value: 'x', label: 'X' }], activeValue: ['x'], fieldNames: fields, defaultFieldNames: fields };
  const view = render(<Menu {...props} />);
  const item = view.container.querySelector('li');
  Object.defineProperty(item, 'offsetTop', { value: 42 });
  view.rerender(<Menu {...props} visible />);
  expect(item.parentNode.scrollTop).toBe(42);
});

it('scrolls the time column to the new selection and selects an option', async () => {
  const onSelect = jest.fn();
  const props = { options: [{ value: '00' }, { value: '01' }], type: 'hour', prefixCls: 'time', onSelect };
  const view = render(<TimeColumn {...props} selectedIndex={0} />);
  const next = view.getByText('01');
  Object.defineProperty(next, 'offsetTop', { value: 36 });
  view.rerender(<TimeColumn {...props} selectedIndex={1} />);
  await waitFor(() => expect(next.closest('div').scrollTop).toBe(36));
  fireEvent.click(next);
  expect(onSelect).toHaveBeenCalledWith('hour', '01');
});

it('rates the left half of a star using its host width', () => {
  const change = jest.fn();
  const view = render(<Rate allowHalf onChange={change} />);
  const star = view.getAllByRole('radio')[1];
  Object.defineProperty(star, 'clientWidth', { value: 40 });
  const click = new MouseEvent('click', { bubbles: true, clientX: 5 });
  Object.defineProperty(click, 'pageX', { value: 5 });
  fireEvent(star.firstChild, click);
  expect(change).toHaveBeenCalledWith(1.5);
});

it('handles arrow keys only on a slider handle after StrictMode remount', () => {
  const change = jest.fn();
  const view = render(<StrictMode><Slider defaultValue={20} tooltipVisible={false} onChange={change} /></StrictMode>);
  const handle = view.getByRole('slider');
  fireEvent.keyDown(handle.parentNode, { keyCode: 39 });
  expect(change).not.toHaveBeenCalled();
  fireEvent.keyDown(handle, { keyCode: 39 });
  expect(change.mock.calls).toEqual([[21]]);
});
