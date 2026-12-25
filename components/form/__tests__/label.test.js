import React from 'react';
import { render, screen, userEvent } from '../../../tests/helpers/test-utils';
import Form from '..';

const labelledItems = props => [
  <Form.Item key="latin" label="Latin:" labelLayout="horizontal" {...props}>input</Form.Item>,
  <Form.Item key="chinese" label="Chinese：" labelLayout="horizontal" {...props}>input</Form.Item>,
];

describe('Form labels', () => {
  it('normalizes the two colon variants in a horizontal form', () => {
    const { container } = render(<Form>{labelledItems()}</Form>);
    expect(Array.from(container.querySelectorAll('label'), label => label.textContent))
      .toEqual(['Latin', 'Chinese']);
  });

  it.each(['disabled', 'vertical'])('preserves explicit colons when the layout setting is %s', setting => {
    const props = setting === 'disabled' ? { colon: false } : {};
    const layout = setting === 'vertical' ? 'vertical' : 'horizontal';
    const { container } = render(<Form layout={layout}>{labelledItems(props)}</Form>);
    expect(Array.from(container.querySelectorAll('label'), label => label.textContent))
      .toEqual(['Latin:', 'Chinese：']);
  });

  it('renders the control wrappers and applies the requested column span', () => {
    const { container } = render(
      <Form>
        <Form.Item labelLayout="horizontal" labelCol={{ span: 6 }} wrapperCol={{ span: 14 }}>input</Form.Item>
        <Form.Item>input</Form.Item>
      </Form>,
    );
    expect(container.querySelectorAll('.c7n-form-item-control-wrapper')).toHaveLength(2);
    expect(container.querySelectorAll('.c7n-form-item-control-wrapper.c7n-col-14')).toHaveLength(1);
  });

  it('focuses the input associated with each label', async () => {
    const App = Form.create()(({ form }) => (
      <Form>
        <Form.Item label="First" labelLayout="horizontal">{form.getFieldDecorator('first')(<input />)}</Form.Item>
        <Form.Item label="Second" labelLayout="horizontal">{form.getFieldDecorator('second')(<input />)}</Form.Item>
      </Form>
    ));
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByText('First', { selector: 'label' }));
    expect(screen.getByRole('textbox', { name: 'First' })).toHaveFocus();
    await user.click(screen.getByText('Second', { selector: 'label' }));
    expect(screen.getByRole('textbox', { name: 'Second' })).toHaveFocus();
  });

  it('focuses a field with brackets and dots in its decorated ID', async () => {
    const App = Form.create()(({ form }) => (
      <Form>
        <Form.Item label="Name" labelLayout="horizontal">{form.getFieldDecorator('member[0].name.firstname')(<input />)}</Form.Item>
      </Form>
    ));
    render(<App />);
    await userEvent.click(screen.getByText('Name', { selector: 'label' }));
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus();
  });
});
