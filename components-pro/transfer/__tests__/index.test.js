import React from 'react';
import { fireEvent, render, screen, within } from '../../../tests/helpers/test-utils';
import Transfer from '..';
import DataSet from '../../data-set';
import TransferTest from './transferTest';

const titles = ['Available', 'Selected'];
const optionData = [
  { text: 'Jack', value: 'jack' },
  { text: 'Huazhen', value: 'huazhen' },
  { text: 'Lucy', value: 'lucy' },
  { text: 'Niu', value: 'jiaqin' },
  { text: 'Shao', value: 'shao' },
];

function setup(props = {}) {
  const onUpdate = jest.fn();
  const options = new DataSet({ data: optionData, selection: 'single' });
  const dataSet = new DataSet({
    data: [{ member: 'huazhen' }],
    fields: [{ name: 'member', type: 'string', label: 'Member', textField: 'text', valueField: 'value', options }],
    events: { update: onUpdate },
  });
  const view = render(<Transfer dataSet={dataSet} name="member" titles={titles} operations={['Add', 'Remove']} {...props} />);
  const [source, target] = titles.map(title => within(screen.getByText(title).closest('.c7n-pro-transfer')));
  return { ...view, source, target, onUpdate, dataSet };
}

describe('Pro Transfer', () => {
  it('renders two lists and two initially disabled move buttons', () => {
    const { source, target } = setup();
    expect(source.getByText('Jack')).toBeVisible();
    expect(target.getByText('Huazhen')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Add' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Remove' })).toBeDisabled();
  });

  it('styles the list while search has focus', () => {
    const { source } = setup({ searchable: true });
    const input = source.getByRole('textbox');
    const list = input.closest('.c7n-pro-transfer');
    fireEvent.focus(input);
    expect(list).toHaveClass('c7n-pro-transfer-focused');
    fireEvent.blur(input);
    expect(list).not.toHaveClass('c7n-pro-transfer-focused');
  });

  it('renders selection controls for the declarative example', () => {
    render(<TransferTest />);
    expect(screen.getAllByRole('checkbox')).toHaveLength(5);
    expect(screen.getByText('Jack')).toBeVisible();
  });

  it('checks all four available options from the source header', () => {
    const { source } = setup();
    fireEvent.click(source.getAllByRole('checkbox')[0]);
    source.getAllByRole('checkbox').forEach(checkbox => expect(checkbox).toBeChecked());
    expect(screen.getByRole('button', { name: 'Add' })).toBeEnabled();
  });

  it('moves available options into the target and updates the bound field', () => {
    const { source, target, onUpdate } = setup();
    expect(target.getAllByRole('checkbox')).toHaveLength(2);
    fireEvent.click(source.getAllByRole('checkbox')[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(target.getByText('Jack')).toBeVisible();
    expect(target.getByText('Shao')).toBeVisible();
    expect(source.queryByText('Jack')).not.toBeInTheDocument();
    expect(onUpdate).toHaveBeenCalledWith(expect.objectContaining({ name: 'member' }));
  });
});
