import React from 'react';
import { render, screen, userEvent } from '../../../tests/helpers/test-utils';
import Form from '..';
import DataSet from '../../data-set';
import TextField from '../../text-field';
import NumberField from '../../number-field';
import Password from '../../password';
import Button from '../../button';
import EmailField from '../../email-field';

const { FormVirtualGroup } = Form;
class FormTest extends React.Component {
  ds = new DataSet({
    data: [
      {
        phone: 1800000000,
        age: 18,
        sex: 'F',
        email: 'xxx@choerodon.io',
        homepage: 'https://choerodon.io',
      },
    ],
    fields: [
      {
        name: 'phone',
        type: 'string',
        label: '手机号',
        labelWidth: 150,
        required: true,
        pattern: '^1[3-9]\\d{9}$',
      }, // /^1[3-9]\d{9}$/
      {
        name: 'password',
        type: 'string',
        label: '密码',
        required: true,
      },
      {
        name: 'age',
        type: 'number',
        label: '年龄',
        required: true,
        min: 18,
        step: 1,
        help: '我们需要确定你的年龄',
      },
      { name: 'email', type: 'email', label: '邮箱', required: true },
    ],
  });

  changeField = () => {
    this.ds.current.getField('code').set('textField', 'description');
  };

  render () {
    return (
      <Form dataSet={this.ds} style={{ width: '4.5rem' }} {...this.props}>
        <TextField name="phone" />
        <Password name="password" />
        <NumberField name="age" addonAfter="周岁" showHelp="tooltip" />
        <EmailField name="email" />
        <div>
          <Button type="submit">注册</Button>
          <Button type="reset" style={{ marginLeft: 8 }}>
            重置
          </Button>
          <Button onClick={this.changeField} style={{ marginLeft: 8 }}>
            设置代码描述的textField
          </Button>
        </div>
      </Form>
    );
  }
}


class GroupForm extends React.Component {

  state = {
    showGroup: true,
    showGroup2: true,
  };

  toggleShow = () => {
    this.setState((prevState) => ({
      showGroup: !prevState.showGroup,
    }));
  };

  toggleShow2 = () => {
    this.setState((prevState) => ({
      showGroup2: !prevState.showGroup2,
    }));
  };

  render () {
    const { showGroup, showGroup2 } = this.state;
    return (
      <Form id="basic" style={{ width: '4rem' }}>
        <TextField
          label="手机号"
          labelWidth={150}
          pattern="1[3-9]\d{9}"
          name="phone"
          required
          clearButton
          addonBefore="+86"
          addonAfter="中国大陆"
        />
        {
          showGroup && (
            <FormVirtualGroup className="virtual-group">
              <TextField
                label="姓名1"
              />
              <TextField
                label="姓名2"
              />
              {
                showGroup2 && (
                  <FormVirtualGroup className="virtual-group2">
                    <TextField
                      label="姓名3"
                    />
                    <TextField
                      label="姓名4"
                    />
                    <TextField
                      label="姓名5"
                    />
                  </FormVirtualGroup>
                )
              }
            </FormVirtualGroup>
          )
        }
        <div>
          <Button type="button" onClick={this.toggleShow}>切换</Button>
          <Button type="button" onClick={this.toggleShow2}>切换2</Button>
        </div>
      </Form>
    );
  }
}

describe('Pro Form', () => {
  it('preserves bound values and controls while toggling its disabled state', () => {
    const ref = React.createRef();
    const { container, rerender } = render(<FormTest ref={ref} disabled />);
    const dataSet = ref.current.ds;
    const record = dataSet.current;
    const original = record.toData();
    const host = container.querySelector('form');
    const expectHost = disabled => {
      expect(host).toBeInTheDocument();
      expect(host.querySelectorAll('input')).toHaveLength(5);
      expect(host.querySelectorAll('input.c7n-pro-password-fix-autofill')).toHaveLength(1);
      const inputs = Array.from(host.querySelectorAll('input[name]:not([type="hidden"])'));
      const buttons = screen.getAllByRole('button');
      expect(inputs.map(input => input.name)).toEqual(['phone', 'password', 'age', 'email']);
      expect(inputs.map(input => input.value)).toEqual(['1800000000', '', '18', 'xxx@choerodon.io']);
      expect(buttons.map(button => button.textContent.trim())).toEqual(['注册', '重置', '设置代码描述的textField']);
      expect(buttons.map(button => button.type)).toEqual(['submit', 'reset', 'button']);
      expect(inputs.map(input => input.disabled)).toEqual(Array(4).fill(disabled));
      expect(buttons.map(button => button.disabled)).toEqual(Array(3).fill(disabled));
      expect(ref.current.ds).toBe(dataSet);
      expect(dataSet.current).toBe(record);
      expect(record.toData()).toEqual(original);
    };
    expectHost(true);
    rerender(<FormTest ref={ref} />);
    expectHost(false);
    rerender(<FormTest ref={ref} disabled />);
    expectHost(true);
  });

  it('propagates useColon to each rendered field label across changes', () => {
    const { container, rerender } = render(<FormTest useColon />);
    const labels = () => container.querySelectorAll('td.c7n-pro-field-label-useColon');
    expect(labels()).toHaveLength(4);
    rerender(<FormTest useColon={false} />);
    expect(labels()).toHaveLength(0);
    rerender(<FormTest useColon />);
    expect(labels()).toHaveLength(4);
  });

  it('adds and removes nested virtual groups through the toggle buttons', async () => {
    const user = userEvent.setup();
    const { container } = render(<GroupForm />);
    const expectGroups = (inputCount, outer, inner) => {
      expect(screen.getAllByRole('textbox')).toHaveLength(inputCount);
      expect(container.querySelectorAll('.c7n-pro-input-wrapper.virtual-group')).toHaveLength(outer);
      expect(container.querySelectorAll('.c7n-pro-input-wrapper.virtual-group2')).toHaveLength(inner);
    };
    expectGroups(6, 2, 3);
    expect(screen.getAllByRole('button')).toHaveLength(2);
    const first = () => screen.getByRole('button', { name: '切换' });
    const second = () => screen.getByRole('button', { name: '切换2' });
    await user.click(first());
    expectGroups(1, 0, 0);
    await user.click(first());
    await user.click(second());
    expectGroups(3, 2, 0);
    await user.click(second());
    expectGroups(6, 2, 3);
  });
});
