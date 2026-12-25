import React from 'react';
import { fireEvent, render, screen, waitFor } from '../../../tests/helpers/test-utils';
import Tooltip from '..';
import Button from '../../button';
import getPlacements from '../placements';

const delays = { mouseEnterDelay: 0, mouseLeaveDelay: 0 };
const bubble = text => screen.queryByText(text)?.closest('.c7n-tooltip');

async function checkHidden(text) {
  await waitFor(() => {
    const popup = bubble(text);
    if (popup) expect(popup).toHaveClass('c7n-tooltip-hidden');
  });
}

describe('Tooltip', () => {
  it('reports visibility changes for nonempty titles and honors controlled visibility', async () => {
    const onVisibleChange = jest.fn();
    const view = props => (
      <Tooltip {...delays} onVisibleChange={onVisibleChange} {...props}>
        <button type="button">Trigger</button>
      </Tooltip>
    );
    const { rerender } = render(view({ title: '' }));
    const trigger = screen.getByRole('button', { name: 'Trigger' });
    fireEvent.mouseEnter(trigger);
    fireEvent.mouseLeave(trigger);
    expect(onVisibleChange).not.toHaveBeenCalled();

    const title = 'Have a nice day!';
    rerender(view({ title }));
    fireEvent.mouseEnter(trigger);
    expect(await screen.findByText(title)).toBeVisible();
    expect(onVisibleChange).toHaveBeenLastCalledWith(true);
    fireEvent.mouseLeave(trigger);
    expect(onVisibleChange).toHaveBeenLastCalledWith(false);
    await checkHidden(title);

    rerender(view({ title, visible: false }));
    fireEvent.mouseEnter(trigger);
    expect(onVisibleChange).toHaveBeenLastCalledWith(true);
    const callCount = onVisibleChange.mock.calls.length;
    expect(bubble(title)).toHaveClass('c7n-tooltip-hidden');
    fireEvent.mouseLeave(trigger);
    expect(onVisibleChange).toHaveBeenCalledTimes(callCount);
    await checkHidden(title);
  });

  it.each(['native', 'component'])('hides on leaving the wrapper for a disabled %s button', async kind => {
    const onVisibleChange = jest.fn();
    render(
      <Tooltip title="Disabled action" {...delays} onVisibleChange={onVisibleChange}>
        {kind === 'native'
          ? <button type="button" disabled>Trigger</button>
          : <Button disabled>Trigger</Button>}
      </Tooltip>,
    );
    const button = screen.getByRole('button', { name: 'Trigger' });
    const wrapper = button.parentElement;
    expect(button).toBeDisabled();
    expect(wrapper.tagName).toBe('SPAN');
    fireEvent.mouseEnter(wrapper);
    expect(await screen.findByText('Disabled action')).toBeVisible();
    expect(onVisibleChange).toHaveBeenLastCalledWith(true);
    fireEvent.mouseLeave(wrapper);
    expect(onVisibleChange).toHaveBeenLastCalledWith(false);
    await checkHidden('Disabled action');
  });

  it.each([undefined, 'block'])('keeps the display style of a disabled button with display %s', display => {
    render(
      <Tooltip title="Disabled action">
        <Button disabled style={display ? { display } : undefined}>Trigger</Button>
      </Tooltip>,
    );
    const button = screen.getByRole('button');
    if (display) expect(button.parentElement).toHaveStyle({ display });
    else expect(button.parentElement).toHaveClass('c7n-btn-disabled-wrapper');
  });

  it('does not wrap a disabled button for a click trigger', () => {
    const { container } = render(
      <Tooltip title="Disabled action" trigger="click" {...delays}>
        <button type="button" disabled>Trigger</button>
      </Tooltip>,
    );
    expect(container.firstElementChild).toBe(screen.getByRole('button'));
  });

  it('aligns the arrow against the midpoint instead of the edge when configured', async () => {
    const edge = getPlacements().bottomLeft;
    const centered = getPlacements({ arrowPointAtCenter: true }).bottomLeft;
    expect(edge.points).toEqual(['tl', 'bl']);
    expect(centered.points).toEqual(['tl', 'bc']);
    expect(centered.offset[0]).toBe(-21);
    render(
      <Tooltip title="Centered tooltip" placement="bottomLeft" arrowPointAtCenter trigger="click" {...delays}>
        <button type="button">Trigger</button>
      </Tooltip>,
    );
    fireEvent.click(screen.getByRole('button'));
    expect((await screen.findByText('Centered tooltip')).closest('.c7n-tooltip')).toHaveClass('c7n-tooltip-placement-bottomLeft');
  });
});
