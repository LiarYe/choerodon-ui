import React, { createRef, forwardRef, memo } from 'react';
import axios from 'axios';
import Lov from 'choerodon-ui/pro/lib/lov';
import DataSet from 'choerodon-ui/pro/lib/data-set';
import Transfer from 'choerodon-ui/pro/lib/transfer';
import Select from 'choerodon-ui/pro/lib/select/index';
import YearPicker from 'choerodon-ui/pro/lib/year-picker';
import Button from 'choerodon-ui/pro/lib/button/Button';
import { act, fireEvent, render, waitFor } from '../../../tests/helpers/test-utils';

// Isolate the unrelated legacy tooltip singleton; the field and popup are real.
jest.mock('choerodon-ui/pro/lib/tooltip/singleton', () => ({ hide: jest.fn(), show: jest.fn() }));

const HighlightHost = ({ children, ref }) => <section ref={ref}>{children}</section>;
const ForwardHighlight = forwardRef(({ children }, ref) => <section ref={ref}>{children}</section>);

it.each([ForwardHighlight, HighlightHost, memo(HighlightHost)])('aligns Select to the highlight root while retaining input focus and outside dismissal', Highlight => {
  const field = createRef();
  const host = createRef();
  const mountPopup = jest.fn(() => document.body);
  const { container, getByText } = render(
    <Select ref={field} highlight highlightRenderer={(_, wrapper) => <Highlight ref={host}>{wrapper}</Highlight>}
      addonBefore="prefix" trigger={['click']} getPopupContainer={mountPopup} popupContent={<span>popup content</span>} />,
  );
  const input = container.querySelector('input[type="text"]');
  expect(host.current).toBe(container.firstElementChild);
  expect(field.current.getRootDomNode()).toBe(host.current);
  act(() => field.current.focus());
  expect(document.activeElement).toBe(input);
  act(() => field.current.setPopup(true));
  expect(mountPopup).toHaveBeenCalledWith(host.current);
  [input, getByText('popup content'), document.body].forEach(node => {
    fireEvent.mouseDown(node);
    act(() => field.current.trigger.handleDocumentMouseDown.flush());
    expect(field.current.popup).toBe(node !== document.body);
  });
});

it('opens YearPicker on click but not while readOnly', () => {
  const change = jest.fn();
  const view = readOnly => <YearPicker readOnly={readOnly} onPopupHiddenChange={change} />;
  jest.useFakeTimers();
  try {
    const { container, rerender } = render(view(true));
    const input = container.querySelector('input');
    fireEvent.click(input);
    act(() => jest.runAllTimers());
    expect(change).not.toHaveBeenCalled();
    rerender(view(false));
    fireEvent.click(input);
    // Observe opening before the visibility monitor checks jsdom's zero-size host.
    act(() => jest.advanceTimersByTime(150));
    expect(change.mock.calls).toEqual([[false]]);
  } finally {
    jest.useRealTimers();
  }
});

it('falls back only to mounted field hosts when a renderer exposes no ref', () => {
  const field = createRef();
  function Opaque({ children }) { return <aside>{children}</aside>; }
  const view = keep => <Select ref={field} addonAfter="suffix" highlight
    highlightRenderer={(_, wrapper) => <Opaque>{keep && wrapper}</Opaque>} />;
  const { container, rerender } = render(view(true));
  const group = container.querySelector('aside').firstElementChild;
  expect(group.className).toContain('group-wrapper');
  expect(field.current.getRootDomNode()).toBe(group);
  rerender(view(false));
  expect(field.current.getRootDomNode()).toBeNull();
});

it('keeps the Lov button instance and renderer refs through replacement and unmount', () => {
  const field = createRef();
  const cleanup = jest.fn();
  const callback = jest.fn(() => cleanup);
  const object = createRef();
  const view = ref => <Lov ref={field} mode="button" highlight highlightRenderer={(_, buttons) => <section ref={ref}>{buttons}</section>} />;
  const { container, rerender, unmount } = render(view(callback));
  const lov = field.current;
  const button = lov.element;
  expect(button).toBeInstanceOf(Button);
  expect(callback).toHaveBeenCalledWith(container.firstElementChild);
  expect(lov.getRootDomNode()).toBe(container.firstElementChild);
  act(() => lov.focus());
  expect(document.activeElement).toBe(container.querySelector('button'));
  rerender(view(object));
  expect(cleanup).toHaveBeenCalledTimes(1);
  expect(object.current).toBe(container.firstElementChild);
  expect(field.current).toBe(lov);
  expect(lov.element).toBe(button);
  unmount();
  expect(object.current).toBeNull();
  expect(field.current).toBeNull();
  expect(lov.getRootDomNode()).toBeNull();
});

it.each([false, true])('handles background LOV query failure (detail: %s)', async detail => {
  const field = createRef();
  const failure = new Error('fixture-rows');
  const loadFailed = jest.fn();
  const options = new DataSet({
    axios: axios.create({ adapter: async () => { throw failure; } }),
    transport: { read: { url: '/rows' } },
    feedback: { loadFailed },
  });
  render(<Lov ref={field} options={options} mode="button" noCache readOnly={detail}
    showDetailWhenReadonly={detail} value={detail ? { value: 1, meaning: 'Existing' } : undefined} />);
  act(() => field.current.afterOpen(options));
  if (detail) {
    expect(options.paging).toBe(false);
  }
  await waitFor(() => expect(loadFailed).toHaveBeenCalledWith(failure));
  expect(options.getState('__LOV_QUERY_STATE__')).toBeUndefined();
  expect(options.paging).toBe(true);
});

it.each(['blur', 'open'])('handles background LOV request failure on %s', async action => {
  const field = createRef();
  const loadFailed = jest.fn();
  const options = new DataSet({
    axios: axios.create({ adapter: async () => { throw new Error('fixture-rows'); } }),
    transport: { read: { url: '/rows' } },
    feedback: { loadFailed },
  });
  const dataSet = new DataSet({ fields: [{ name: 'item', options }], autoCreate: true });
  render(<Lov ref={field} dataSet={dataSet} name="item" searchAction="blur" autoSelectSingle viewMode="modal" />);
  act(() => {
    if (action === 'blur') {
      field.current.syncValueOnBlur('missing');
    } else {
      field.current.handleOpenModal();
    }
  });
  await waitFor(() => expect(loadFailed).toHaveBeenCalledTimes(1));
});

it('renders custom Transfer children for both lists and still accepts Option children', () => {
  const renderPane = jest.fn(({ direction }) => <span>{direction} pane</span>);
  const { getByText, rerender } = render(<Transfer>{renderPane}</Transfer>);
  expect(getByText('left pane')).toBeTruthy();
  expect(getByText('right pane')).toBeTruthy();
  expect(renderPane).toHaveBeenCalledWith(expect.objectContaining({
    direction: 'left', onItemSelect: expect.any(Function), setTargetOption: undefined,
  }));
  expect(renderPane).toHaveBeenCalledWith(expect.objectContaining({
    direction: 'right', onItemSelect: expect.any(Function), setTargetOption: expect.any(Function),
  }));
  rerender(<Transfer key="options"><Transfer.Option value="one">Option one</Transfer.Option></Transfer>);
  expect(getByText('Option one')).toBeTruthy();
});
