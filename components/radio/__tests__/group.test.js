import React from 'react';
import { render, screen, userEvent } from '../../../tests/helpers/test-utils';
import Radio from '../radio';
import RadioGroup from '../group';

const values = ['A', 'B', 'C'];

function Group(props) {
  return <RadioGroup {...props}>{values.map(value => <Radio key={value} value={value}>{value}</Radio>)}</RadioGroup>;
}

const radio = name => screen.getByRole('radio', { name });

describe('Radio.Group', () => {
  it('responds to pointer entry and exit on the group', async () => {
    const user = userEvent.setup();
    const onMouseEnter = jest.fn();
    const onMouseLeave = jest.fn();
    render(<Group onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave} />);
    await user.hover(radio('A'));
    expect(onMouseEnter).toHaveBeenCalledTimes(1);
    await user.unhover(radio('A'));
    expect(onMouseLeave).toHaveBeenCalledTimes(1);
  });

  it('reports only new selections and updates the uncontrolled selection', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    render(<Group defaultValue="B" onChange={onChange} />);
    expect(radio('B')).toBeChecked();
    await user.click(radio('B'));
    expect(onChange).not.toHaveBeenCalled();
    await user.click(radio('A'));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0].target.value).toBe('A');
    expect(radio('A')).toBeChecked();
    expect(radio('B')).not.toBeChecked();
  });

  it('reports a different selection while the controlled value stays checked', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    const { rerender } = render(<Group value="A" onChange={onChange} />);
    await user.click(radio('A'));
    expect(onChange).not.toHaveBeenCalled();
    await user.click(radio('B'));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0].target.value).toBe('B');
    expect(radio('A')).toBeChecked();
    rerender(<Group value="B" onChange={onChange} />);
    expect(radio('B')).toBeChecked();
  });

  it('renders options as named radios', () => {
    render(<RadioGroup name="choices" options={values.map(value => ({ label: value, value }))} />);
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    values.forEach(name => expect(radio(name)).toHaveAttribute('name', 'choices'));
  });

  it('sets the group name on each radio child', () => {
    render(<Group name="child-choices" />);
    values.forEach(name => expect(radio(name)).toHaveAttribute('name', 'child-choices'));
  });
});
