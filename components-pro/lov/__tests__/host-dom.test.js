import React from 'react';
import { act, render, screen } from '../../../tests/helpers/test-utils';
import Lov from '..';
import DataSet from '../../data-set';

describe('Lov host DOM', () => {
  it('renders the empty editable input and search affordance', () => {
    const { container } = render(<Lov />);
    const input = screen.getByRole('textbox');
    expect(input).toHaveValue('');
    expect(input).not.toHaveAttribute('readonly');
    expect(input).toBeEnabled();
    expect(container.querySelectorAll('input[type="hidden"]')).toHaveLength(1);
    expect(container.querySelectorAll('.icon-search')).toHaveLength(1);
    expect(container.firstElementChild).toHaveClass('c7n-pro-select-lov');
  });

  it('renders two buttons without changing records and preserves bound object values', () => {
    const dataSet = new DataSet({
      autoCreate: true,
      fields: [
        { name: 'code', textField: 'code', type: 'object', lovCode: 'LOV_CODE', lovPara: { code: '111' }, required: true },
        { name: 'code_code', type: 'string', bind: 'code.code' },
        { name: 'code_description', type: 'string', bind: 'code.description' },
      ],
    });
    const record = dataSet.current;
    const before = record.toData();
    render(<Lov dataSet={dataSet} name="code" mode="button" />);
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(2);
    buttons.forEach(button => expect(button).toBeInstanceOf(HTMLButtonElement));
    expect(dataSet.records).toHaveLength(1);
    expect(record.toData()).toEqual(before);
    act(() => { record.set('code', { code: 'A', description: 'Alpha' }); });
    expect(record.get('code_code')).toBe('A');
    expect(record.get('code_description')).toBe('Alpha');
    expect(record.toData().code).toEqual({ code: 'A', description: 'Alpha' });
    expect(screen.getAllByRole('button')).toHaveLength(2);
    expect(dataSet.current).toBe(record);
  });
});
