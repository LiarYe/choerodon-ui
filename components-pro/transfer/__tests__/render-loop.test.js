import React from 'react';
import { act, createEvent, fireEvent, render, screen, within } from '../../../tests/helpers/test-utils';
import { DISABLED_FIELD, Select } from '../../select/Select';
import DataSet from '../../data-set';
import Transfer from '../Transfer';
import TransferList from '../TransferList';
import basicDemo from '../demo/basic.md';

const panel = title => within(screen.getByText(title).closest('.c7n-pro-transfer'));
const listItems = title => panel(title).getAllByRole('menuitem').map(item => item.textContent);
const select = (title, name) => fireEvent.click(panel(title).getByText(name).closest('li'));

describe('Transfer bounded rendering', () => {
  let spies;
  let lists;

  beforeEach(() => {
    lists = new Set();
    spies = [
      [Transfer.prototype, 'renderWrapper'],
      [TransferList.prototype, 'renderWrapper'],
      [Select.prototype, 'processSelectedData'],
      [Select.prototype, 'generateComboOption'],
    ].map(([prototype, method]) => {
      const original = prototype[method];
      let calls = 0;
      return jest.spyOn(prototype, method).mockImplementation(function track(...args) {
        calls += 1;
        if (calls > 100) throw new Error(`Transfer did not settle in ${method}`);
        if (prototype === TransferList.prototype) lists.add(this);
        return original.apply(this, args);
      });
    });
  });

  afterEach(() => spies.forEach(spy => spy.mockRestore()));

  it('moves the demo options in both directions and allows Enter on the move button', async () => {
    const { container } = render(basicDemo);
    const buttons = () => Array.from(container.querySelectorAll('.c7n-pro-transfer-operation button'));
    select('Source', 'Jack');
    const right = buttons().find(button => button.querySelector('.icon-navigate_next'));
    expect(right).toBeEnabled();
    act(() => right.focus());
    expect(right).toHaveFocus();
    const enter = createEvent.keyDown(right, { key: 'Enter', keyCode: 13, cancelable: true });
    fireEvent(right, enter);
    expect(enter.defaultPrevented).toBe(false);
    await act(async () => { fireEvent.click(right); });
    expect(listItems('Target')).toEqual(['Jack']);
    expect(listItems('Source')).toEqual(['Lucy', 'Wu']);
    expect(buttons().find(button => button.querySelector('.icon-navigate_next'))).toBeDisabled();
    select('Target', 'Jack');
    const left = buttons().find(button => button.querySelector('.icon-navigate_before'));
    expect(left).toBeEnabled();
    await act(async () => { fireEvent.click(left); });
    expect(listItems('Source')).toEqual(['Jack', 'Lucy', 'Wu']);
    expect(panel('Target').queryByText('Jack')).not.toBeInTheDocument();
  });

  it('settles after controlled updates without rewriting identical filtered records', () => {
    const options = new DataSet({ data: [{ value: 'a', meaning: 'Alpha' }, { value: 'b', meaning: 'Beta' }] });
    const view = (value, titles) => <Transfer options={options} value={value} titles={titles} sortable searchable />;
    const { rerender } = render(view(['b'], ['Source', 'Target']));
    expect(listItems('Target')).toEqual(['Beta']);
    rerender(view(['a'], ['Source', 'Target']));
    expect(listItems('Target')).toEqual(['Alpha']);
    const filtered = options.getState('targetFilteredOptions');
    expect(filtered).toEqual([options.get(0)]);
    rerender(view(['a'], ['Available', 'Selected']));
    expect(options.getState('targetFilteredOptions')).toBe(filtered);
    expect(listItems('Selected')).toEqual(['Alpha']);
    expect(spies[0].mock.calls.length).toBeLessThan(8);
    expect(spies[1].mock.calls.length).toBeLessThan(16);
  });

  it('preserves search, disabled selection, movement, sorting and one-way removal', async () => {
    const options = new DataSet({ data: [
      { value: 'a', meaning: 'Alpha' },
      { value: 'b', meaning: 'Beta' },
      { value: 'c', meaning: 'Gamma', [DISABLED_FIELD]: true },
    ] });
    const onChange = jest.fn();
    const view = oneWay => (
      <Transfer options={options} defaultValue={['b']} sortable searchable oneWay={oneWay}
        titles={['Source', 'Target']} operations={['Add', 'Remove']} sortOperations={['Up', 'Down']} onChange={onChange} />
    );
    const { rerender } = render(view(false));
    const button = name => screen.getByRole('button', { name });
    fireEvent.click(panel('Source').getAllByRole('checkbox')[0]);
    await act(async () => { fireEvent.click(button('Add')); });
    expect(listItems('Target')).toEqual(['Beta', 'Alpha']);
    expect(panel('Source').getByText('Gamma')).toBeVisible();
    act(() => { options.locate(0); });
    await act(async () => { fireEvent.click(button('Down')); });
    expect(listItems('Target')).toEqual(['Alpha', 'Beta']);
    const search = panel('Target').getByRole('textbox');
    fireEvent.input(search, { target: { value: 'Beta' } });
    expect(listItems('Target')).toEqual(['Beta']);
    fireEvent.input(search, { target: { value: '' } });
    expect(listItems('Target')).toEqual(['Alpha', 'Beta']);
    select('Target', 'Alpha');
    await act(async () => { fireEvent.click(button('Remove')); });
    expect(listItems('Target')).toEqual(['Beta']);
    rerender(view(true));
    fireEvent.click(panel('Target').getByText('Beta').closest('li').querySelector('.c7n-pro-transfer-item-icon'));
    expect(panel('Target').queryByText('Beta')).not.toBeInTheDocument();
    expect(onChange).toHaveBeenLastCalledWith(null, ['b'], undefined);
  }, 20000);

  it('retains declarative options across updates and disposes reactions when unmounted', () => {
    const ref = React.createRef();
    const options = [
      <Transfer.Option key="a" value="a">Alpha</Transfer.Option>,
      <Transfer.Option key="b" value="b">Beta</Transfer.Option>,
    ];
    const view = titles => (
      <Transfer ref={ref} defaultValue={['b']} titles={titles}>
        {options}
      </Transfer>
    );
    const { rerender, unmount } = render(view(['Source', 'Target']));
    const transfer = ref.current;
    rerender(view(['Available', 'Selected']));
    expect(listItems('Available')).toEqual(['Alpha']);
    expect(listItems('Selected')).toEqual(['Beta']);
    expect(transfer.options.length).toBe(2);
    expect(lists.size).toBe(2);
    [transfer, ...lists].forEach(instance => {
      expect(instance.checkValueReaction).toEqual(expect.any(Function));
    });
    unmount();
    [transfer, ...lists].forEach(instance => {
      expect(instance.checkValueReaction).toBeUndefined();
    });
  });
});
