import React from 'react';
import { act, fireEvent, render, screen } from '../../../tests/helpers/test-utils';
import Input from '..';
import Form from '../../form';
import focusTest from '../../../tests/helpers/focusTest';

const { TextArea } = Input;

describe('Input', () => {
  focusTest(Input);

  it('should support maxLength', () => {
    render(<Input maxLength={3} />);
    expect(screen.getByRole('textbox')).toHaveAttribute('maxlength', '3');
  });
});

focusTest(TextArea);

describe('TextArea', () => {
  it('should auto calculate height according to content length', () => {
    jest.useFakeTimers();
    const measurement = jest.spyOn(Element.prototype, 'scrollHeight', 'get').mockImplementation(function measuredHeight() {
      return this.value.split('\n').length * 20;
    });
    try {
      const props = { readOnly: true, autosize: true, style: { boxSizing: 'content-box', padding: 0 } };
      const { rerender } = render(<TextArea value="" {...props} />);
      const textarea = screen.getByRole('textbox');
      rerender(<TextArea value={'1111\n2222\n3333'} {...props} />);
      act(() => jest.runOnlyPendingTimers());
      expect(textarea).toHaveStyle({ height: '60px' });
      rerender(<TextArea value="1111" {...props} />);
      act(() => jest.runOnlyPendingTimers());
      expect(textarea).toHaveStyle({ height: '20px' });
    } finally {
      measurement.mockRestore();
      jest.useRealTimers();
    }
  });

  it('should support disabled', () => {
    render(<TextArea disabled />);
    expect(screen.getByRole('textbox')).toBeDisabled();
  });

  it('should support maxLength', () => {
    render(<TextArea maxLength={10} />);
    expect(screen.getByRole('textbox')).toHaveAttribute('maxlength', '10');
    expect(screen.getByText('0/10')).toBeVisible();
  });
});

describe('As Form Control', () => {
  it('should be reset when wrapped in form.getFieldDecorator without initialValue', () => {
    class Demo extends React.Component {
      reset = () => {
        const { form } = this.props;
        form.resetFields();
      };

      render() {
        const {
          form: { getFieldDecorator },
        } = this.props;
        return (
          <Form>
            <Form.Item>{getFieldDecorator('input')(<Input aria-label="Input" />)}</Form.Item>
            <Form.Item>{getFieldDecorator('textarea')(<Input.TextArea aria-label="Text area" />)}</Form.Item>
            <button type="button" onClick={this.reset}>
              reset
            </button>
          </Form>
        );
      }
    }
    const DemoForm = Form.create()(Demo);
    render(<DemoForm />);
    const input = screen.getByRole('textbox', { name: 'Input' });
    const textarea = screen.getByRole('textbox', { name: 'Text area' });
    fireEvent.change(input, { target: { value: '111' } });
    fireEvent.change(textarea, { target: { value: '222' } });
    expect(input).toHaveValue('111');
    expect(textarea).toHaveValue('222');
    fireEvent.click(screen.getByRole('button', { name: 'reset' }));
    expect(input).toHaveValue('');
    expect(textarea).toHaveValue('');
  });
});

describe('Input.Search', () => {
  it('should support suffix', () => {
    render(<Input.Search suffix={<span>suffix</span>} />);
    expect(screen.getByText('suffix')).toBeVisible();
    expect(screen.getByRole('textbox')).toBeVisible();
    expect(screen.getByRole('button')).toBeVisible();
  });
});
