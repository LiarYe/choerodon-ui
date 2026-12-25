import React from 'react';
import { act, render, screen } from '../../../tests/helpers/test-utils';
import Lov from '..';
import DataSet from '../../data-set';

describe('Lov-pro', () => {
  it('render correctly', () => {
    const { container } = render(<Lov />);
    expect(screen.getByRole('textbox')).toBeEnabled();
    expect(container.querySelector('.icon-search')).toBeVisible();
  });

  const ds = new DataSet({
    autoCreate: true,
    fields: [
      {
        name: 'code',
        textField: 'code',
        type: 'object',
        lovCode: 'LOV_CODE',
        lovPara: { code: '111' },
        required: true,
      },
      { name: 'code_code', type: 'string', bind: 'code.code' },
      { name: 'code_description', type: 'string', bind: 'code.description' },
    ],
  });

  it('keeps the button instance for focus and resolves its host for DOM operations', () => {
    const ref = React.createRef();
    render(<Lov ref={ref} dataSet={ds} name="code" mode="button" />);
    const [button] = screen.getAllByRole('button');
    expect(ref.current.domNode).toBe(button);
    expect(ref.current.element).not.toBe(button);
    act(() => ref.current.focus());
    expect(button).toHaveFocus();
    expect(button).toHaveClass(`${ref.current.prefixCls}-focused`);
    act(() => ref.current.blur());
    expect(button).not.toHaveClass(`${ref.current.prefixCls}-focused`);
  });

  it('resolves the current group without overriding the popup alignment target', () => {
    const ref = React.createRef();
    const target = document.createElement('div');
    const getPopupAlignTarget = () => target;
    const { container, rerender } = render(<Lov ref={ref} addonAfter="after" getPopupAlignTarget={getPopupAlignTarget} />);
    expect(ref.current.domNode).toBe(container.firstElementChild);
    expect(ref.current.domNode).not.toBe(ref.current.wrapper);
    expect(ref.current.trigger.props.getRootDomNode()).toBe(target);
    rerender(<Lov ref={ref} getPopupAlignTarget={getPopupAlignTarget} />);
    expect(ref.current.domNode).toBe(ref.current.wrapper);
  });

  it('render mode button', () => {
    render(<Lov dataSet={ds} name="code" mode="button" />);
    expect(screen.getAllByRole('button')).toHaveLength(2);
  });
});
