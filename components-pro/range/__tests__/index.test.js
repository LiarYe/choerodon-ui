import React from 'react';
import { fireEvent, render, screen, userEvent, waitFor } from '../../../tests/helpers/test-utils';
import Range from '..';
import DataSet from '../../data-set';

function setup(defaultValue, props = {}) {
  const dataSet = new DataSet({
    autoCreate: true,
    fields: [{ name: 'range', type: 'number', defaultValue, min: 0, max: 100, step: 1 }],
  });
  const view = render(<Range dataSet={dataSet} name="range" {...props} />);
  return { ...view, dataSet, handle: screen.getByRole('slider') };
}

describe('Range', () => {
  it('shows the DataSet value in a tooltip while hovering the handle', async () => {
    const user = userEvent.setup();
    const { handle } = setup(50, { tipFormatter: value => value + ' percent' });
    expect(handle).toHaveAttribute('aria-valuenow', '50');
    expect(screen.queryByText('50 percent')).not.toBeInTheDocument();
    await user.hover(handle);
    const tooltip = await screen.findByText('50 percent');
    expect(tooltip).toBeVisible();
    await user.unhover(handle);
    await waitFor(() => expect(tooltip.closest('.c7n-tooltip')).toHaveClass('c7n-tooltip-hidden'));
  });

  it('commits a drag along the track to the bound record', () => {
    const onChange = jest.fn();
    const { container, dataSet, handle } = setup(0, { onChange });
    const slider = container.querySelector('.c7n-pro-range');
    const bounds = { x: 0, y: 0, left: 0, top: 0, right: 100, bottom: 20, width: 100, height: 20 };
    jest.spyOn(slider, 'getBoundingClientRect').mockReturnValue(bounds);
    const track = slider.querySelector('.c7n-pro-range-track');
    fireEvent.mouseDown(track, { clientX: 20, clientY: 10, button: 0 });
    fireEvent.mouseMove(document, { clientX: 75, clientY: 10, buttons: 1 });
    fireEvent.mouseUp(document, { clientX: 75, clientY: 10 });
    expect(dataSet.current.get('range')).toBe(75);
    expect(handle).toHaveAttribute('aria-valuenow', '75');
    expect(onChange).toHaveBeenLastCalledWith(75);
  });
});
