import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';
import Dropdown from '..';
import Avatar from '../../avatar';
import Button from '../../button';
import DatePicker from '../../date-picker';
import Input from '../../input';
import Menu from '../../menu';
import Popconfirm from '../../popconfirm';
import Popover from '../../popover';
import Progress from '../../progress';
import Slider from '../../slider';
import Tooltip from '../../tooltip';

const overlay = <Menu><Menu.Item key="one">1st item</Menu.Item></Menu>;

it('opens the menu on hover, uses the button as its anchor, and closes on leave', async () => {
  const getPopupContainer = jest.fn(() => document.body);
  const onVisibleChange = jest.fn();
  const { getByRole } = render(
    <Dropdown overlay={overlay} getPopupContainer={getPopupContainer} onVisibleChange={onVisibleChange}>
      <Button>Actions</Button>
    </Dropdown>,
  );
  const button = getByRole('button', { name: 'Actions' });

  fireEvent.mouseEnter(button);
  await waitFor(() => {
    expect(getByRole('menuitem', { name: '1st item' })).toBeTruthy();
    expect(getPopupContainer).toHaveBeenCalledWith(button);
  });

  fireEvent.mouseLeave(button);
  await waitFor(() => expect(onVisibleChange).toHaveBeenLastCalledWith(false));
});

it('tracks the link and disabled wrapper after the button changes its host', () => {
  const dropdown = React.createRef();
  const { getByRole, rerender } = render(
    <Dropdown ref={dropdown} overlay={overlay}><Button href="#actions">Actions</Button></Dropdown>,
  );
  expect(dropdown.current.getTriggerNode()).toBe(getByRole('link'));

  rerender(<Dropdown ref={dropdown} overlay={overlay}><Button>Actions</Button></Dropdown>);
  expect(dropdown.current.getTriggerNode()).toBe(getByRole('button'));

  const tooltip = React.createRef();
  rerender(<Tooltip ref={tooltip} title="Unavailable"><Button disabled>Actions</Button></Tooltip>);
  const wrapper = getByRole('button').closest('.c7n-btn-disabled-wrapper');
  expect(wrapper).not.toBeNull();
  expect(tooltip.current.getHostNode()).toBe(wrapper);
});

it('uses the outermost input element as its tooltip anchor as wrappers change', async () => {
  const tooltip = React.createRef();
  const getPopupContainer = jest.fn(() => document.body);
  const { container, getByRole, rerender } = render(
    <Tooltip ref={tooltip} title="Value" trigger={['focus']} getPopupContainer={getPopupContainer}><Input /></Tooltip>,
  );
  expect(tooltip.current.getHostNode()).toBe(container.firstElementChild);
  expect(tooltip.current.getHostNode().classList.contains('c7n-input-has-border')).toBe(true);
  fireEvent.focus(getByRole('textbox'));
  await waitFor(() => expect(getPopupContainer).toHaveBeenCalledWith(container.firstElementChild));

  rerender(<Tooltip ref={tooltip} title="Value"><Input suffix="kg" addonBefore="Weight" /></Tooltip>);
  expect(tooltip.current.getHostNode()).toBe(container.firstElementChild);
  expect(tooltip.current.getHostNode().classList.contains('c7n-input-group-wrapper')).toBe(true);

  rerender(<Tooltip ref={tooltip} title="Value"><Input border={false} /></Tooltip>);
  expect(tooltip.current.getHostNode()).toBe(getByRole('textbox'));
});

it('anchors an avatar group tooltip to the hovered avatar', async () => {
  const getPopupContainer = jest.fn(() => document.body);
  const { findByText, getByText } = render(
    <Avatar.Group><Tooltip title="Ada Lovelace" getPopupContainer={getPopupContainer}><Avatar>A</Avatar></Tooltip></Avatar.Group>,
  );
  const avatar = getByText('A').closest('.c7n-avatar');
  fireEvent.mouseEnter(avatar);
  await findByText('Ada Lovelace');
  expect(getPopupContainer).toHaveBeenCalledWith(avatar);
});

it.each([
  ['DatePicker', DatePicker],
  ['MonthPicker', DatePicker.MonthPicker],
  ['WeekPicker', DatePicker.WeekPicker],
])('anchors the %s calendar to the input wrapper on click', async (_name, Picker) => {
  const getCalendarContainer = jest.fn(() => document.body);
  const { getByRole } = render(<Picker getCalendarContainer={getCalendarContainer} />);
  const input = getByRole('textbox');
  fireEvent.click(input);
  await waitFor(() => expect(getCalendarContainer).toHaveBeenCalledWith(input.closest('.c7n-input-affix-wrapper')));
});

describe('tooltip alignment', () => {
  beforeEach(() => {
    jest.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockImplementation(() => document.body);
  });

  afterEach(() => jest.restoreAllMocks());

  it('aligns the segmented progress tooltip without replacing the caller ref or hover handler', async () => {
    const ref = React.createRef();
    const onMouseEnter = jest.fn();
    const getPopupContainer = jest.fn(() => document.body);
    const { container, findByText } = render(
      <Tooltip title="3 done" getPopupContainer={getPopupContainer}>
        <Progress ref={ref} percent={60} successPercent={30} onMouseEnter={onMouseEnter} />
      </Tooltip>,
    );
    const progress = container.querySelector('.c7n-progress');
    fireEvent.mouseEnter(progress);
    const label = await findByText('3 done');
    expect(onMouseEnter).toHaveBeenCalledTimes(1);
    expect(ref.current).toBeInstanceOf(Progress);
    expect(getPopupContainer).toHaveBeenCalledWith(progress);
    await waitFor(() => expect(label.closest('.c7n-tooltip').style.transformOrigin).toBeTruthy());
  });

  it('aligns the slider value tooltip on handle hover', async () => {
    const { getByRole, findByText } = render(<Slider defaultValue={30} tipFormatter={value => `Value ${value}`} />);
    fireEvent.mouseEnter(getByRole('slider'));
    const label = await findByText('Value 30');
    await waitFor(() => expect(label.closest('.c7n-tooltip').style.transformOrigin).toBeTruthy());
  });

  it('aligns the collapsed menu tooltip on item hover', async () => {
    const { getByRole } = render(
      <Menu mode="inline" inlineCollapsed><Menu.Item key="one">Collapsed item</Menu.Item></Menu>,
    );
    fireEvent.mouseEnter(getByRole('menuitem'));
    await waitFor(() => {
      const popup = document.querySelector('.c7n-menu-inline-collapsed-tooltip');
      expect(popup?.style.transformOrigin).toBeTruthy();
    });
  });
});

it.each([
  ['Popconfirm', Popconfirm, { title: 'Confirm' }],
  ['Popover', Popover, { content: 'Details' }],
])('anchors an outer tooltip to the button inside %s', async (_name, Popup, props) => {
  const getPopupContainer = jest.fn(() => document.body);
  const { getByRole, findByText } = render(
    <Tooltip title="Outer tooltip" getPopupContainer={getPopupContainer}>
      <Popup {...props}><Button>Open</Button></Popup>
    </Tooltip>,
  );
  const button = getByRole('button', { name: 'Open' });
  fireEvent.mouseEnter(button);
  await findByText('Outer tooltip');
  expect(getPopupContainer).toHaveBeenCalledWith(button);
});
