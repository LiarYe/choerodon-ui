import React from 'react';
import { act, fireEvent, render } from '@testing-library/react';
import Tabs from '../../components/tabs';
import { normalizePanes } from '../../components/tabs/utils';
import FilterSelect from '../../components/table/FilterSelect';
import ActionButton from '../../components/modal/ActionButton';
import Dropdown from '../../components-pro/dropdown/Dropdown';
import OverflowTip from '../../components-pro/overflow-tip';

import Select from '../../components-pro/select';
import TriggerField from '../../components-pro/trigger-field';
import TimelineItem from '../../components/timeline/TimelineItem';
import AutoComplete from '../../components/auto-complete';

it('keeps Select instances on the default TriggerField prototype chain', () => {
  const ref = React.createRef();
  render(<Select ref={ref} />);
  expect(ref.current).toBeInstanceOf(TriggerField);
});

it('defaults the timeline item head to blue without overriding an explicit color', () => {
  const { container, rerender } = render(<TimelineItem prefixCls="timeline" />);
  expect(container.querySelector('.timeline-item-head-blue')).not.toBeNull();
  rerender(<TimelineItem prefixCls="timeline" color="red" />);
  expect(container.querySelector('.timeline-item-head-red')).not.toBeNull();
});

it.each([[true, 'width'], [false, 'minWidth']])('measures the opened AutoComplete popup (match width: %s)', (matchWidth, property) => {
  const options = new Set(['first', 'second'].map(value => <AutoComplete.Option key={value} value={value}>{value}</AutoComplete.Option>));
  const { getByRole, getAllByRole, unmount } = render(
    <AutoComplete dropdownMatchSelectWidth={matchWidth} dataSource={['fallback']}>{options}</AutoComplete>,
  );
  const combobox = getByRole('combobox');
  Object.defineProperty(combobox.parentElement, 'offsetWidth', { value: 213 });
  fireEvent.click(combobox);
  expect(combobox.getAttribute('aria-expanded')).toBe('true');
  expect(getAllByRole('option').map(option => option.textContent)).toEqual(['first', 'second']);
  const popup = getByRole('listbox').closest('.c7n-select-dropdown');
  expect(popup.style[property]).toBe('213px');
  unmount();
  expect(document.body.contains(popup)).toBe(false);
});

it('renders the custom AutoComplete input alongside dataSource options', () => {
  const autoComplete = new AutoComplete({ children: <textarea aria-label="custom" />, dataSource: ['fallback'] });
  autoComplete.context = { getPrefixCls: name => name };
  const select = autoComplete.render();
  expect(select.props.children.map(option => option.props.children)).toEqual(['fallback']);
  const input = select.props.getInputElement().props.children;
  expect(input.type).toBe('textarea');
  expect(input.props['aria-label']).toBe('custom');
});

it('exposes count defaults to the tab header without overriding false or zero', () => {
  const [panes] = normalizePanes([<Tabs.TabPane key="a" count={100} />, <Tabs.TabPane key="b" showCount={false} overflowCount={0} />]);
  expect(panes.get('a')).toMatchObject({ showCount: true, overflowCount: 99 });
  expect(panes.get('b')).toMatchObject({ showCount: false, overflowCount: 0 });
});

it('resolves a bigint filter column from its select option value', () => {
  const column = { key: BigInt('9007199254740993'), filters: [] };
  const select = new FilterSelect({ columns: [column] });
  expect(select.findColumn(String(column.key))).toBe(column);
});

it('preserves both modal button refs while focusing the first button', () => {
  jest.useFakeTimers();
  try {
    const cancel = React.createRef();
    const ok = React.createRef();
    const { unmount } = render(<ActionButton autoFocus cancelProps={{ buttonProps: { ref: cancel } }} okProps={{ buttonProps: { ref: ok } }} />);
    act(() => { jest.runOnlyPendingTimers(); });
    expect(cancel.current.element).toBe(document.activeElement);
    expect(ok.current.element.tagName).toBe('BUTTON');
    unmount();
    expect(cancel.current).toBeNull();
    expect(ok.current).toBeNull();
  } finally { jest.useRealTimers(); }
});

it('respects defaultVisible unless defaultHidden is explicitly set', () => {
  const { unmount } = render(<Dropdown defaultVisible overlay={<span>visible overlay</span>}><button type="button">trigger</button></Dropdown>);
  expect(document.body.textContent).toContain('visible overlay');
  unmount();
  render(<Dropdown defaultVisible defaultHidden overlay={<span>hidden overlay</span>}><button type="button">trigger</button></Dropdown>);
  expect(document.body.textContent).not.toContain('hidden overlay');
});

it('measures overflow on a trigger from another document', () => {
  const iframe = document.body.appendChild(document.createElement('iframe'));
  const container = iframe.contentDocument.body;
  const { unmount } = render(<OverflowTip title="measured tip" trigger={['click']} getPopupContainer={() => container}><span>overflow</span></OverflowTip>, { container });
  try {
    const node = container.querySelector('span');
    Object.defineProperty(node, 'scrollWidth', { value: 100 });
    fireEvent.click(node);
    expect(container.textContent).toContain('measured tip');
  } finally { unmount(); iframe.remove(); }
});
