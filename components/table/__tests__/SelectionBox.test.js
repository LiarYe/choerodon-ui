import React from 'react';
import { act, render, screen } from '../../../tests/helpers/test-utils';
import createStore from '../createStore';
import SelectionBox from '../SelectionBox';

const getDefaultStore = selectedRowKeys => {
  return createStore({
    selectedRowKeys: selectedRowKeys || [],
    selectionDirty: false,
  });
};

describe('SelectionBox', () => {
  it('unchecked by selectedRowKeys ', () => {
    render(
      <SelectionBox
        store={getDefaultStore()}
        rowIndex="1"
        disabled={false}
        onChange={() => {}}
        defaultSelection={[]}
      />,
    );

    expect(screen.getByRole('checkbox')).not.toBeChecked();
  });

  it('checked by selectedRowKeys ', () => {
    render(
      <SelectionBox
        store={getDefaultStore(['1'])}
        rowIndex="1"
        disabled={false}
        onChange={() => {}}
        defaultSelection={[]}
      />,
    );

    expect(screen.getByRole('checkbox')).toBeChecked();
  });

  it('checked by defaultSelection', () => {
    render(
      <SelectionBox
        store={getDefaultStore()}
        rowIndex="1"
        disabled={false}
        onChange={() => {}}
        defaultSelection={['1']}
      />,
    );

    expect(screen.getByRole('checkbox')).toBeChecked();
  });

  it('checked when store change', () => {
    const store = getDefaultStore();
    render(
      <SelectionBox
        store={store}
        rowIndex="1"
        disabled={false}
        onChange={() => {}}
        defaultSelection={[]}
      />,
    );

    act(() => store.setState({
      selectedRowKeys: ['1'],
      selectionDirty: true,
    }));

    expect(screen.getByRole('checkbox')).toBeChecked();
  });

  it('passes props to Checkbox', () => {
    const checkboxProps = {
      name: 'testName',
      id: 'testId',
    };
    render(
      <SelectionBox
        store={getDefaultStore()}
        rowIndex="1"
        disabled={false}
        onChange={() => {}}
        defaultSelection={['1']}
        {...checkboxProps}
      />,
    );
    expect(screen.getByRole('checkbox')).toHaveAttribute('name', checkboxProps.name);
    expect(screen.getByRole('checkbox')).toHaveAttribute('id', checkboxProps.id);
  });

  it('passes props to Radios', () => {
    const radioProps = {
      name: 'testName',
      id: 'testId',
    };
    render(
      <SelectionBox
        store={getDefaultStore()}
        rowIndex="1"
        disabled={false}
        onChange={() => {}}
        defaultSelection={['1']}
        type="radio"
        {...radioProps}
      />,
    );
    expect(screen.getByRole('radio')).toHaveAttribute('name', radioProps.name);
    expect(screen.getByRole('radio')).toHaveAttribute('id', radioProps.id);
  });
});
