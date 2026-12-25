import React, { memo, useContext } from 'react';
import { observable, runInAction } from 'mobx';
import { observer } from 'mobx-react';
import { act, render } from '../../../tests/helpers/test-utils';
import ConfigProvider from '../ConfigProvider';
import ConfigContext from '../ConfigContext';
import DataSet from '../../../components-dataset';
import useDataSet from '../../../components-pro/use-data-set';

describe('ConfigProvider configuration updates', () => {
  it.each([undefined, []])('preserves a dirty DataSet across children updates with dependencies %p', deps => {
    let context;
    let dataSet;
    const factory = jest.fn(() => ({
      fields: [{ name: 'name', type: 'string' }],
      data: [{ name: 'original' }],
    }));
    const Consumer = ({ label }) => {
      context = useContext(ConfigContext);
      dataSet = useDataSet(factory, deps);
      return <span>{label}</span>;
    };
    const lovModalProps = { style: { width: 100 } };
    const element = label => <ConfigProvider lovModalProps={lovModalProps}>
      <ConfigProvider><Consumer label={label} /></ConfigProvider>
    </ConfigProvider>;
    const view = render(element('first'));
    const previousContext = context;
    const previousDataSet = dataSet;
    const record = dataSet.current;
    expect(dataSet).toBeInstanceOf(DataSet);
    expect(dataSet.dirty).toBe(false);
    act(() => { record.set('name', 'edited'); });
    expect(dataSet.dirty).toBe(true);
    view.rerender(element('next'));
    expect(view.container.textContent).toBe('next');
    expect(context).toBe(previousContext);
    expect(context.getConfig).toBe(previousContext.getConfig);
    expect(dataSet).toBe(previousDataSet);
    expect(dataSet.current).toBe(record);
    expect(dataSet.current.get('name')).toBe('edited');
    expect(dataSet.current.dirty).toBe(true);
    expect(dataSet.dirty).toBe(true);
    expect(factory).toHaveBeenCalledTimes(1);
    view.unmount();
  });

  it('propagates replaced object and function configurations through a stable nested provider', () => {
    let context;
    const Consumer = memo(() => {
      context = useContext(ConfigContext);
      return <span>{context.getConfig('lovModalProps').style.width}:{context.getTooltip('button')}</span>;
    });
    const child = <ConfigProvider><Consumer /></ConfigProvider>;
    const firstTooltip = () => 'always';
    const nextTooltip = () => 'overflow';
    const element = (width, tooltip) => <ConfigProvider lovModalProps={{ style: { width } }} tooltip={tooltip}>{child}</ConfigProvider>;
    const view = render(element(1, firstTooltip));
    const previous = context;
    view.rerender(element(2, nextTooltip));
    expect(view.container.textContent).toBe('2:overflow');
    expect(context.getConfig('tooltip')).toBe(nextTooltip);
    expect(context.getConfig).not.toBe(previous.getConfig);
    expect(previous.getConfig('lovModalProps').style.width).toBe(1);
    expect(previous.getConfig('tooltip')).toBe(firstTooltip);
    view.unmount();
  });

  it('preserves React identity and plain nested reactivity across prop updates', () => {
    let context;
    const callback = () => null;
    const type = React.forwardRef(callback);
    const node = React.createElement(type);
    const Consumer = observer(() => {
      context = useContext(ConfigContext);
      return <span>{context.getConfig('lovModalProps').style.width}</span>;
    });
    const element = (title, width) => <ConfigProvider lovModalProps={{ title, onOk: callback, style: { width } }}>
      <Consumer />
    </ConfigProvider>;
    const view = render(element(node, 1));
    const previous = context.getConfig('lovModalProps');
    expect(previous.title).toBe(node);
    expect(previous.title.type).toBe(type);
    expect(previous.onOk).toBe(callback);
    act(() => runInAction(() => { previous.style.width = 2; }));
    expect(view.container.textContent).toBe('2');
    const next = React.createElement(React.memo(callback));
    view.rerender(element(next, 3));
    expect(context.getConfig('lovModalProps').title).toBe(next);
    expect(context.getConfig('lovModalProps').onOk).toBe(callback);
    expect(previous.title).toBe(node);
    act(() => runInAction(() => { context.getConfig('lovModalProps').style.width = 4; }));
    expect(view.container.textContent).toBe('4');
    view.unmount();
  });

  it('updates a stable memoized consumer without mutating an earlier context snapshot', () => {
    let context;
    const Consumer = memo(() => {
      context = useContext(ConfigContext);
      return <span>{context.getPrefixCls('button')}:{context.getProPrefixCls('table')}</span>;
    });
    const child = <Consumer />;
    const view = render(<ConfigProvider prefixCls="first" proPrefixCls="first-pro">{child}</ConfigProvider>);
    const previous = context;
    expect(view.container.textContent).toBe('first-button:first-pro-table');
    view.rerender(<ConfigProvider prefixCls="next" proPrefixCls="next-pro">{child}</ConfigProvider>);
    expect(view.container.textContent).toBe('next-button:next-pro-table');
    expect(previous.getPrefixCls('button')).toBe('first-button');
    expect(context.getPrefixCls('button', 'custom')).toBe('custom');
    view.unmount();
  });

  it('preserves observable nested configuration updates', () => {
    const customizable = observable({ Table: false });
    const Consumer = observer(() => {
      const context = useContext(ConfigContext);
      return <span>{String(context.getCustomizable('Table'))}</span>;
    });
    const view = render(<ConfigProvider customizable={customizable}><Consumer /></ConfigProvider>);
    expect(view.container.textContent).toBe('false');
    act(() => runInAction(() => { customizable.Table = true; }));
    expect(view.container.textContent).toBe('true');
    view.unmount();
  });

  it('distinguishes explicit undefined overrides from removed keys and isolates siblings', () => {
    const Consumer = observer(() => {
      const context = useContext(ConfigContext);
      return <span>{String(context.getConfig('tableBorder'))}</span>;
    });
    const children = config => <><ConfigProvider {...config}><Consumer /></ConfigProvider><ConfigProvider><Consumer /></ConfigProvider></>;
    const view = render(<ConfigProvider tableBorder>{children({ tableBorder: undefined })}</ConfigProvider>);
    expect(Array.from(view.container.querySelectorAll('span'), node => node.textContent)).toEqual(['undefined', 'true']);
    view.rerender(<ConfigProvider tableBorder>{children({ tableBorder: false })}</ConfigProvider>);
    expect(Array.from(view.container.querySelectorAll('span'), node => node.textContent)).toEqual(['false', 'true']);
    view.rerender(<ConfigProvider tableBorder>{children({})}</ConfigProvider>);
    expect(Array.from(view.container.querySelectorAll('span'), node => node.textContent)).toEqual(['true', 'true']);
    view.rerender(<ConfigProvider tableBorder={false}>{children({})}</ConfigProvider>);
    expect(Array.from(view.container.querySelectorAll('span'), node => node.textContent)).toEqual(['false', 'false']);
    view.unmount();
  });
});
