import React from 'react';
import { act, fireEvent, render } from '@testing-library/react';
import DataSet from 'choerodon-ui/dataset';
import Collapse from '..';
import RcCollapse from '../../rc-components/collapse';
import Form from '../../../components-pro/form';
import TextField from '../../../components-pro/text-field';

it('opens every invalid panel from one DataSet validation, except disabled panels', async () => {
  const dataSet = new DataSet({ autoCreate: true, fields: [{ name: 'name', required: true }] });
  const onChange = jest.fn();
  const { getByRole } = render(
    <Collapse onChange={onChange}>
      <Collapse.Panel key="direct" header="Direct" dataSet={dataSet}>
        <Form dataSet={dataSet}><TextField name="name" /></Form>
      </Collapse.Panel>
      <Collapse.Panel key="context" header="Context" forceRender>
        <Form dataSet={dataSet}><TextField name="name" /></Form>
      </Collapse.Panel>
      <Collapse.Panel key="disabled" header="Disabled" disabled dataSet={dataSet} />
    </Collapse>,
  );
  const expanded = name => getByRole('button', { name }).getAttribute('aria-expanded');

  await act(async () => {
    expect(await dataSet.validate()).toBe(false);
  });
  expect(['Direct', 'Context', 'Disabled'].map(expanded)).toEqual(['true', 'true', 'false']);
  expect(onChange).toHaveBeenCalledTimes(2);
  expect(onChange.mock.calls[1][0]).toEqual(expect.arrayContaining(['direct', 'context']));

  await act(async () => {
    expect(await dataSet.validate()).toBe(false);
  });
  expect(onChange).toHaveBeenCalledTimes(2);

  fireEvent.click(getByRole('button', { name: 'Direct' }));
  await act(async () => {
    dataSet.current.set('name', 'Valid name');
    expect(await dataSet.validate()).toBe(true);
  });
  expect(['Direct', 'Context', 'Disabled'].map(expanded)).toEqual(['false', 'true', 'false']);
});

it('expands panels through onChange for controlled collapses', async () => {
  const dataSet = new DataSet({ autoCreate: true, fields: [{ name: 'name', required: true }] });
  function ControlledCollapse() {
    const [activeKey, setActiveKey] = React.useState([]);
    return (
      <Collapse activeKey={activeKey} onChange={setActiveKey}>
        <Collapse.Panel key="direct" header="Direct" dataSet={dataSet} />
      </Collapse>
    );
  }
  const { getByRole } = render(<ControlledCollapse />);
  await act(async () => {
    expect(await dataSet.validate()).toBe(false);
  });
  expect(getByRole('button', { name: 'Direct' }).getAttribute('aria-expanded')).toBe('true');
});

it('keeps accordion exclusivity when validation expands panels', async () => {
  const dataSet = new DataSet({ autoCreate: true, fields: [{ name: 'name', required: true }] });
  const { getByRole } = render(
    <Collapse accordion>
      <Collapse.Panel key="one" header="One" dataSet={dataSet} />
      <Collapse.Panel key="two" header="Two" dataSet={dataSet} />
    </Collapse>,
  );
  const expanded = name => getByRole('tab', { name }).getAttribute('aria-expanded');
  await act(async () => {
    expect(await dataSet.validate()).toBe(false);
  });
  expect([expanded('One'), expanded('Two')].filter(state => state === 'true')).toHaveLength(1);
});

it.each([['public', Collapse], ['vendored', RcCollapse]])('%s panel shows its arrow by default and respects false', (_, Component) => {
  const expandIcon = jest.fn(() => <i data-custom-arrow="true" />);
  const { container } = render(
    <Component prefixCls="test-collapse" expandIcon={expandIcon}>
      <Component.Panel key="default" header="Default" />
      <Component.Panel key="hidden" header="Hidden" showArrow={false} />
    </Component>,
  );
  expect(expandIcon).toHaveBeenCalledTimes(1);
  expect(expandIcon).toHaveBeenCalledWith(expect.objectContaining({
    header: 'Default', showArrow: true, isActive: false, destroyInactivePanel: false, forceRender: false, hidden: false,
  }));
  expect(container.querySelectorAll('[data-custom-arrow]')).toHaveLength(1);
});

it('uses the same resolved props for the direct panel and its icon renderer', () => {
  const expandIcon = jest.fn(() => null);
  const { getByRole, getByText } = render(
    <RcCollapse.Panel prefixCls="panel" expandIcon={expandIcon} forceRender hidden={undefined}>
      Content
    </RcCollapse.Panel>,
  );
  expect(getByRole('button').getAttribute('aria-expanded')).toBe('false');
  expect(getByText('Content')).not.toBeNull();
  expect(expandIcon).toHaveBeenCalledWith(expect.objectContaining({
    isActive: false, destroyInactivePanel: false, showArrow: true, hidden: false, forceRender: true,
  }));
});
