import React, { createRef, useContext } from 'react';
import { isAction, isObservableProp, runInAction } from 'mobx';
import { act, render, renderHook, screen } from '../../../tests/helpers/test-utils';
import TextField from '../../text-field';
import Select from '../../select';
import CheckBox from '../../check-box';
import AutoComplete from '../../auto-complete';
import ScreeningItem from '../../screening/ScreeningItem';
import Table from '../../table';
import DataSet from '../../data-set';
import FormContext from '../../form/FormContext';

describe('MobX component migration', () => {
  it('updates context without retaining removed props or records', () => {
    const first = new DataSet({ fields: [{ name: 'name' }], data: [{ name: 'first' }] });
    const second = new DataSet({ fields: [{ name: 'name' }], data: [{ name: 'second' }] });
    const { result: { current: context } } = renderHook(() => useContext(FormContext));
    const field = (dataSet, disabled) => (
      <FormContext.Provider value={{ ...context, disabled }}>
        <TextField dataSet={dataSet} name="name" />
      </FormContext.Provider>
    );
    const { rerender } = render(field(first, false));
    const editor = screen.getByRole('textbox');
    expect(editor).toHaveValue('first');
    rerender(field(second, true));
    expect(editor).toHaveValue('second');
    expect(editor).toBeDisabled();
    rerender(field(undefined, false));
    expect(editor).not.toHaveValue('second');
    expect(editor).toBeEnabled();
  });

  it('keeps inherited actions bound and controlled values current', () => {
    const ref = createRef();
    const { rerender } = render(<TextField ref={ref} value="first" />);
    const instance = ref.current;
    expect(isObservableProp(instance, 'isFocused')).toBe(true);
    expect(isObservableProp(instance, 'text')).toBe(true);
    expect(isAction(instance.setValue)).toBe(true);
    const editor = screen.getByRole('textbox');
    act(() => editor.focus());
    expect(editor).toHaveFocus();
    expect(instance.isFocused).toBe(true);
    rerender(<TextField ref={ref} value="second" disabled />);
    expect(editor).toHaveValue('second');
    expect(editor).toBeDisabled();
    rerender(<TextField ref={ref} value="second" />);
    expect(editor).toBeEnabled();
  });

  it('inherits checkbox actions and preserves default checked initialization', () => {
    const ref = createRef();
    render(<CheckBox ref={ref} defaultChecked value="yes" unCheckedValue="no" />);
    const instance = ref.current;
    const checkbox = screen.getByRole('checkbox');
    expect(isAction(instance.setValue)).toBe(true);
    expect(isAction(instance.setChecked)).toBe(true);
    expect(instance.value).toBe('yes');
    expect(checkbox).toBeChecked();
    act(() => instance.setChecked(false));
    expect(instance.value).toBe('no');
    expect(checkbox).not.toBeChecked();
    act(() => instance.setChecked(true));
    expect(instance.value).toBe('yes');
    expect(checkbox).toBeChecked();
  });

  it('inherits bound autocomplete actions and executes overridden handlers', () => {
    const ref = createRef();
    render(<AutoComplete ref={ref} />);
    const instance = ref.current;
    const { handleChange, handleFocus } = instance;
    expect(isAction(handleChange)).toBe(true);
    expect(isAction(handleFocus)).toBe(true);
    instance.isChoose = true;
    act(() => handleChange({ target: { value: 'typed' } }));
    expect(instance.isChoose).toBe(false);
    expect(instance.text).toBe('typed');
    expect(screen.getByRole('textbox')).toHaveValue('typed');
    act(() => handleFocus({ target: { value: 'focused' } }));
    expect(instance.inputText).toBe('focused');
    expect(instance.isFocused).toBe(true);
  });

  it('caches screening options and invalidates them when children or selection mode change', () => {
    const ref = createRef();
    const onConfirm = jest.fn();
    const screening = (option, options) => (
      <ScreeningItem ref={ref} name="filter" onConfirm={onConfirm} options={options}>
        <Select.Option value={option}>{option.toUpperCase()}</Select.Option>
      </ScreeningItem>
    );
    const { rerender } = render(screening('a'));
    const instance = ref.current;
    const options = instance.options;
    expect(options).toBe(instance.options);
    expect(options.get(0).get('value')).toBe('a');
    rerender(screening('b'));
    const nextOptions = instance.options;
    expect(nextOptions).not.toBe(options);
    expect(nextOptions).toBe(instance.options);
    expect(nextOptions.get(0).get('value')).toBe('b');
    act(() => instance.handleMultiple());
    expect(instance.options.selection).toBe('multiple');
    expect(instance.options).not.toBe(nextOptions);
    expect(instance.options).toBe(instance.options);
    const suppliedOptions = new DataSet({ data: [{ value: 'supplied' }] });
    rerender(screening('b', suppliedOptions));
    expect(instance.options).toBe(suppliedOptions);
    rerender(screening('b'));
    expect(instance.options.get(0).get('value')).toBe('b');
  });

  it('retains option identity and disposes committed subscriptions', () => {
    const ref = createRef();
    const { rerender, unmount } = render(<Select ref={ref}><Select.Option value="a">A</Select.Option><Select.Option value="b">B</Select.Option></Select>);
    const instance = ref.current;
    expect(instance.options).toHaveLength(2);
    expect(instance.options).toBe(instance.options);
    expect(instance.checkValueReaction).toBeDefined();
    rerender(<Select ref={ref}><Select.Option value="c">C</Select.Option></Select>);
    expect(instance.options).toHaveLength(1);
    expect(instance.options.get(0).get('value')).toBe('c');
    unmount();
    expect(instance.checkValueReaction).toBeUndefined();
  });

  it('renders observable table columns and record updates', () => {
    const dataSet = new DataSet({ fields: [{ name: 'name', type: 'string' }], data: [{ name: 'first' }] });
    render(<Table dataSet={dataSet} columns={[{ name: 'name', width: 100 }]} queryBar="none" />);
    expect(screen.getByText('first')).toBeVisible();
    act(() => runInAction(() => dataSet.current.set('name', 'second')));
    expect(screen.getByText('second')).toBeVisible();
  });
});
