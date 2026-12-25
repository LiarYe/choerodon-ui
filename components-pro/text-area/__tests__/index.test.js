import React from 'react';
import { act, fireEvent, render, screen, userEvent } from '../../../tests/helpers/test-utils';
import DataSet from '../../data-set';
import TextArea from '..';

describe('TextArea-pro', () => {
  const input = () => screen.getByRole('textbox');

  it('renders a native textarea with default rows and resize', () => {
    render(<TextArea />);
    expect(input().tagName).toBe('TEXTAREA');
    expect(input()).toHaveAttribute('rows', '4');
    expect(input()).toHaveStyle({ resize: 'none' });
  });

  it('updates rows and resize and restores defaults when props are removed', () => {
    const { rerender } = render(<TextArea rows={7} resize="vertical" />);
    expect(input()).toHaveAttribute('rows', '7');
    expect(input()).toHaveStyle({ resize: 'vertical' });
    rerender(<TextArea rows={2} resize="horizontal" />);
    expect(input()).toHaveAttribute('rows', '2');
    expect(input()).toHaveStyle({ resize: 'horizontal' });
    rerender(<TextArea />);
    expect(input()).toHaveAttribute('rows', '4');
    expect(input()).toHaveStyle({ resize: 'none' });
  });

  it('uses autoSize minRows and disables resize for a fixed row range', () => {
    const { rerender } = render(<TextArea autoSize={{ minRows: 3, maxRows: 3 }} resize="both" />);
    expect(input()).toHaveAttribute('rows', '3');
    expect(input()).toHaveStyle({ resize: 'none' });
    rerender(<TextArea autoSize={false} resize="vertical" />);
    expect(input()).toHaveAttribute('rows', '4');
    expect(input()).toHaveStyle({ resize: 'vertical' });
  });

  it('updates the disabled state', () => {
    const { rerender } = render(<TextArea />);
    expect(input()).toBeEnabled();
    rerender(<TextArea disabled />);
    expect(input()).toBeDisabled();
  });

  it('does not edit a readonly textarea', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    const { rerender } = render(<TextArea onChange={onChange} />);
    expect(input()).not.toHaveAttribute('readonly');
    rerender(<TextArea readOnly onChange={onChange} />);
    expect(input()).toHaveAttribute('readonly');
    await user.type(input(), 'Ignored');
    expect(input()).toHaveValue('');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('reflects the controlled value when it changes', () => {
    const onChange = jest.fn();
    const { rerender } = render(<TextArea value="text" onChange={onChange} />);
    expect(input()).toHaveValue('text');
    rerender(<TextArea value="text-area" onChange={onChange} />);
    expect(input()).toHaveValue('text-area');
  });

  it('reads and writes the bound DataSet field', () => {
    const dataSet = new DataSet({ data: [{ content: 'textarea' }] });
    render(<TextArea dataSet={dataSet} name="content" resize="both" />);
    expect(input()).toHaveValue('textarea');
    act(() => dataSet.current.set('content', 'external'));
    expect(input()).toHaveValue('external');
    fireEvent.change(input(), { target: { value: 'updated' } });
    fireEvent.blur(input());
    expect(dataSet.current.get('content')).toBe('updated');
  });
});
