import React, { createRef, useContext } from 'react';
import { act, render, renderHook, screen } from '../../../tests/helpers/test-utils';
import CodeArea from '../CodeArea';
import DataSet from '../../data-set';
import FormContext from '../../form/FormContext';

jest.mock('react-codemirror2', () => {
  const { forwardRef } = jest.requireActual('react');
  return {
    Controlled: forwardRef(({ value }, ref) => <textarea ref={ref} value={value || ''} readOnly />),
  };
});

describe('CodeArea subscription lifecycle', () => {
  const createDataSet = value => new DataSet({
    fields: [{ name: 'content', type: 'string' }],
    data: [{ content: value }],
  });
  const editor = () => screen.getByRole('textbox');

  it('does not subscribe or format in the constructor', () => {
    const dataSet = createDataSet('initial');
    const formatter = { getFormatted: jest.fn(value => value) };
    const { result } = renderHook(() => useContext(FormContext));
    const instance = new CodeArea({ ...CodeArea.defaultProps, dataSet, name: 'content', formatter }, result.current);
    expect(instance.disposer).toBeUndefined();
    expect(formatter.getFormatted).not.toHaveBeenCalled();
    dataSet.current.set('content', 'uncommitted');
    expect(formatter.getFormatted).not.toHaveBeenCalled();
    expect(instance.text).toBeUndefined();
  });

  it('synchronizes controlled values, formatter changes and removed options after mount', () => {
    const formatter = { getFormatted: jest.fn((value, options) => (options?.tabWidth ?? 'default') + ':' + value) };
    const nextFormatter = { getFormatted: jest.fn(value => 'next:' + value) };
    const ref = createRef();
    const area = props => <CodeArea ref={ref} {...props} />;
    const options = { tabWidth: 2 };
    const { rerender, unmount } = render(area({ value: 'initial', formatter, prettierOptions: options }));
    const instance = ref.current;
    expect(editor()).toHaveValue('2:initial');
    rerender(area({ value: 'updated', formatter, prettierOptions: options }));
    expect(editor()).toHaveValue('2:updated');
    instance.midText = 'updated';
    rerender(area({ value: 'updated', formatter, prettierOptions: { tabWidth: 4 } }));
    expect(editor()).toHaveValue('4:updated');
    rerender(area({ value: 'updated', formatter }));
    expect(editor()).toHaveValue('default:updated');
    rerender(area({ value: 'updated', formatter: nextFormatter }));
    expect(editor()).toHaveValue('next:updated');
    rerender(area({ value: 'updated' }));
    expect(editor()).toHaveValue('updated');
    rerender(area({ value: undefined }));
    expect(editor()).toHaveValue('');
    unmount();
    expect(instance.disposer).toBeUndefined();
  });

  it('rebinds record values and releases subscriptions and parent form registration', () => {
    const first = createDataSet('first');
    const next = createDataSet('next');
    const formatter = { getFormatted: jest.fn(value => 'formatted:' + value) };
    const formNode = { addField: jest.fn(), removeField: jest.fn() };
    const { result } = renderHook(() => useContext(FormContext));
    const context = { ...result.current, formNode };
    const ref = createRef();
    const area = dataSet => (
      <FormContext.Provider value={context}>
        <CodeArea ref={ref} dataSet={dataSet} name="content" formatter={formatter} />
      </FormContext.Provider>
    );
    const { rerender, unmount } = render(area(first));
    const instance = ref.current;
    expect(formNode.addField).toHaveBeenCalledWith(instance);
    expect(editor()).toHaveValue('formatted:first');
    act(() => instance.setText('local edit'));
    expect(editor()).toHaveValue('local edit');
    act(() => first.current.set('content', 'external'));
    expect(editor()).toHaveValue('formatted:external');
    rerender(area(next));
    expect(editor()).toHaveValue('formatted:next');
    formatter.getFormatted.mockClear();
    act(() => first.current.set('content', 'detached'));
    expect(formatter.getFormatted).not.toHaveBeenCalled();
    act(() => next.current.set('content', 'active'));
    expect(editor()).toHaveValue('formatted:active');
    formNode.removeField.mockClear();
    unmount();
    expect(formNode.removeField).toHaveBeenCalledWith(instance);
    expect(instance.disposer).toBeUndefined();
    expect(instance.resizeObserver).toBeUndefined();
    expect(instance.secondTimeoutId).toBeUndefined();
    formatter.getFormatted.mockClear();
    next.current.set('content', 'after unmount');
    expect(formatter.getFormatted).not.toHaveBeenCalled();
    expect(instance.text).toBe('formatted:active');
  });
});
