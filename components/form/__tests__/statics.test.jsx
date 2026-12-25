import React from 'react';
import Form from 'choerodon-ui/lib/form';
import ProForm from 'choerodon-ui/pro/lib/form';
import TextField from 'choerodon-ui/pro/lib/text-field';
import { render } from '../../../tests/helpers/test-utils';

it('preserves the custom static object on the Form.create wrapper', () => {
  function Profile() { return <Form />; }
  Profile.schema = { name: 'profile' };
  const Wrapped = Form.create()(Profile);
  const { container } = render(<Wrapped />);
  expect(container.querySelector('form')).not.toBeNull();
  expect(Wrapped.schema).toBe(Profile.schema);
});

it('renders default ItemGroup help in the label with or without Form.Item', () => {
  const { getByText } = render(
    <ProForm showHelp="newLine">
      <ProForm.ItemGroup label="Direct" help="Group help"><input /></ProForm.ItemGroup>
      <ProForm.Item>
        <ProForm.ItemGroup label="Wrapped" help="Group help"><input /></ProForm.ItemGroup>
      </ProForm.Item>
    </ProForm>,
  );
  for (const text of ['Direct', 'Wrapped']) {
    expect(getByText(text).closest('label').querySelector('.icon-help')).not.toBeNull();
  }
});

it.each([
  ['newLine', undefined, undefined, false],
  ['label', undefined, undefined, true],
  ['label', 'newLine', undefined, false],
  ['newLine', 'newLine', 'label', true],
])('resolves TextField label help for form=%s, item=%s, field=%s', (form, item, field, expected) => {
  const { getByText } = render(
    <ProForm showHelp={form}>
      <ProForm.Item showHelp={item}>
        <TextField label="Text field" help="Field help" {...(field && { showHelp: field })} />
      </ProForm.Item>
    </ProForm>,
  );
  expect(Boolean(getByText('Text field').closest('label').querySelector('.icon-help'))).toBe(expected);
});

it('respects explicit ItemGroup and Form.Item showHelp overrides', () => {
  const { getByText } = render(
    <ProForm showHelp="label">
      <ProForm.Item showHelp="newLine">
        <ProForm.ItemGroup label="Item override" help="Group help"><input /></ProForm.ItemGroup>
      </ProForm.Item>
      <ProForm.Item showHelp="label">
        <ProForm.ItemGroup label="Group override" help="Group help" showHelp="newLine"><input /></ProForm.ItemGroup>
      </ProForm.Item>
    </ProForm>,
  );
  for (const text of ['Item override', 'Group override']) {
    expect(getByText(text).closest('label').querySelector('.icon-help')).toBeNull();
  }
});
