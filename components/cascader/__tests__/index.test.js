import React from 'react';
import { fireEvent, render, screen, userEvent } from '../../../tests/helpers/test-utils';
import Cascader from '..';
import focusTest from '../../../tests/helpers/focusTest';

const options = [
  {
    value: 'zhejiang',
    label: 'Zhejiang',
    children: [
      {
        value: 'hangzhou',
        label: 'Hangzhou',
        children: [
          {
            value: 'xihu',
            label: 'West Lake',
          },
        ],
      },
    ],
  },
  {
    value: 'jiangsu',
    label: 'Jiangsu',
    children: [
      {
        value: 'nanjing',
        label: 'Nanjing',
        children: [
          {
            value: 'zhonghuamen',
            label: 'Zhong Hua Men',
          },
        ],
      },
    ],
  },
];

describe('Cascader', () => {
  focusTest(Cascader);

  it('keeps options hidden initially and opens the first menu on click', async () => {
    render(<Cascader options={options} />);
    expect(screen.queryByText('Zhejiang')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('textbox'));
    expect(await screen.findByText('Zhejiang')).toBeVisible();
    expect(screen.getByText('Jiangsu')).toBeVisible();
    expect(screen.queryByText('Hangzhou')).not.toBeInTheDocument();
  });

  it('updates the visible label when the value is controlled', () => {
    const { rerender } = render(<Cascader options={options} />);
    rerender(<Cascader options={options} value={['zhejiang', 'hangzhou', 'xihu']} />);
    expect(screen.getByText('Zhejiang / Hangzhou / West Lake')).toBeVisible();
  });

  it('opens all columns for the current default path', async () => {
    render(<Cascader options={options} defaultValue={['zhejiang', 'hangzhou']} />);
    fireEvent.click(screen.getByRole('textbox'));
    expect(await screen.findByText('West Lake')).toBeVisible();
    expect(screen.getByText('Hangzhou')).toBeVisible();
  });

  it('selects a leaf through the three rendered menus', async () => {
    const onChange = jest.fn();
    render(<Cascader options={options} onChange={onChange} />);
    fireEvent.click(screen.getByRole('textbox'));
    fireEvent.click(await screen.findByText('Zhejiang'));
    fireEvent.click(screen.getByText('Hangzhou'));
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('West Lake'));
    expect(onChange).toHaveBeenCalledWith(['zhejiang', 'hangzhou', 'xihu'], [
      options[0], options[0].children[0], options[0].children[0].children[0],
    ]);
    expect(screen.getByText('Zhejiang / Hangzhou / West Lake')).toBeVisible();
  });

  it('removes the last character of the search input with Backspace', async () => {
    const user = userEvent.setup();
    render(<Cascader options={options} showSearch />);
    const input = screen.getByRole('textbox');
    await user.type(input, '123');
    expect(input).toHaveValue('123');
    await user.keyboard('{Backspace}');
    expect(input).toHaveValue('12');
  });

  it('renders a single menu when menuMode is single', async () => {
    render(<Cascader options={options} menuMode="single" />);
    fireEvent.click(screen.getByRole('textbox'));
    const option = await screen.findByText('Zhejiang');
    expect(option.closest('.c7n-cascader-menu-single')).toBeVisible();
  });
});
