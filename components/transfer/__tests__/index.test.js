import React from 'react';
import { fireEvent, render, screen, within } from '../../../tests/helpers/test-utils';
import Transfer from '..';

const listCommonProps = {
  dataSource: [
    {
      key: 'a',
      title: 'a',
    },
    {
      key: 'b',
      title: 'b',
    },
    {
      key: 'c',
      title: 'c',
      disabled: true,
    },
  ],
  selectedKeys: ['a'],
  targetKeys: ['b'],
  lazy: false,
};

const listDisabledProps = {
  dataSource: [
    {
      key: 'a',
      title: 'a',
      disabled: true,
    },
    {
      key: 'b',
      title: 'b',
    },
  ],
  selectedKeys: ['a', 'b'],
  targetKeys: [],
  lazy: false,
};

const searchTransferProps = {
  dataSource: [
    {
      key: '0',
      title: 'content1',
      description: 'description of content1',
      chosen: false,
    },
    {
      key: '1',
      title: 'content2',
      description: 'description of content2',
      chosen: false,
    },
    {
      key: '2',
      title: 'content3',
      description: 'description of content3',
      chosen: false,
    },
    {
      key: '3',
      title: 'content4',
      description: 'description of content4',
      chosen: false,
    },
    {
      key: '4',
      title: 'content5',
      description: 'description of content5',
      chosen: false,
    },
    {
      key: '5',
      title: 'content6',
      description: 'description of content6',
      chosen: false,
    },
  ],
  selectedKeys: [],
  targetKeys: ['3', '4'],
  lazy: false,
};

describe('Transfer', () => {
  it('should render correctly', () => {
    const { container } = render(<Transfer {...listCommonProps} render={item => item.title} />);
    const lists = container.querySelectorAll('.c7n-transfer-list');
    expect(within(lists[0]).getByText('a')).toBeVisible();
    expect(within(lists[1]).getByText('b')).toBeVisible();
    expect(within(lists[0]).getByText('c').closest('li').querySelector('input')).toBeDisabled();
  });

  it('should move selected keys to corresponding list', () => {
    const handleChange = jest.fn();
    const { container } = render(<Transfer {...listCommonProps} onChange={handleChange} />);
    fireEvent.click(container.querySelectorAll('.c7n-transfer-operation button')[1]); // move selected keys to right list
    expect(handleChange).toHaveBeenCalledWith(['a', 'b'], 'right', ['a']);
  });

  it('should move selected keys expect disabled to corresponding list', () => {
    const handleChange = jest.fn();
    const { container } = render(<Transfer {...listDisabledProps} onChange={handleChange} />);
    fireEvent.click(container.querySelectorAll('.c7n-transfer-operation button')[1]); // move selected keys to right list
    expect(handleChange).toHaveBeenCalledWith(['b'], 'right', ['b']);
  });

  it('should uncheck checkbox when click on checked item', () => {
    const handleSelectChange = jest.fn();
    render(<Transfer {...listCommonProps} render={item => item.title} onSelectChange={handleSelectChange} />);
    fireEvent.click(screen.getByText('a').closest('li'));
    expect(handleSelectChange).toHaveBeenLastCalledWith([], []);
  });

  it('should check checkbox when click on unchecked item', () => {
    const handleSelectChange = jest.fn();
    render(<Transfer {...listCommonProps} render={item => item.title} onSelectChange={handleSelectChange} />);
    fireEvent.click(screen.getByText('b').closest('li'));
    expect(handleSelectChange).toHaveBeenLastCalledWith(['a'], ['b']);
  });

  it('should not check checkbox when click on disabled item', () => {
    const handleSelectChange = jest.fn();
    render(<Transfer {...listCommonProps} render={item => item.title} onSelectChange={handleSelectChange} />);
    fireEvent.click(screen.getByText('c').closest('li'));
    expect(handleSelectChange).not.toHaveBeenCalled();
  });

  it('should check all item when click on check all', () => {
    const handleSelectChange = jest.fn();
    const { container } = render(<Transfer {...listCommonProps} render={item => item.title} onSelectChange={handleSelectChange} />);
    fireEvent.click(Array.from(container.querySelectorAll('.c7n-transfer-list-header input[type="checkbox"]')).find(box => !box.checked));
    expect(handleSelectChange).toHaveBeenCalledWith(['a'], ['b']);
  });

  it('should uncheck all item when click on uncheck all', () => {
    const handleSelectChange = jest.fn();
    const { container } = render(<Transfer {...listCommonProps} render={item => item.title} onSelectChange={handleSelectChange} />);
    fireEvent.click(Array.from(container.querySelectorAll('.c7n-transfer-list-header input[type="checkbox"]')).find(box => box.checked));
    expect(handleSelectChange).toHaveBeenCalledWith([], []);
  });

  it('should call `filterOption` when use input in search box', () => {
    const filterOption = (inputValue, option) => inputValue === option.title;
    const { container } = render(<Transfer {...listCommonProps} render={item => item.title} showSearch filterOption={filterOption} />);
    fireEvent.change(container.querySelector('.c7n-transfer-list input[type="text"]'), { target: { value: 'a' } });
    expect(container.querySelectorAll('.c7n-transfer-list:first-child li.c7n-transfer-list-content-item')).toHaveLength(1);
  });

  it('should display the correct count of items when filter by input', () => {
    const filterOption = (inputValue, option) => option.description.indexOf(inputValue) > -1;
    const renderFunc = item => item.title;
    const { container } = render(
      <Transfer
        {...searchTransferProps}
        showSearch
        filterOption={filterOption}
        render={renderFunc}
      />,
    );
    fireEvent.change(container.querySelector('.c7n-transfer-list input[type="text"]'), { target: { value: 'content2' } });
    expect(container.querySelector('.c7n-transfer-list-header-selected')).toHaveTextContent('1 items');
  });

  it('should just check the filtered item when click on check all after search by input', () => {
    const filterOption = (inputValue, option) => option.description.indexOf(inputValue) > -1;
    const renderFunc = item => item.title;
    const handleSelectChange = jest.fn();
    const { container } = render(
      <Transfer
        {...searchTransferProps}
        showSearch
        filterOption={filterOption}
        render={renderFunc}
        onSelectChange={handleSelectChange}
      />,
    );
    fireEvent.change(container.querySelector('.c7n-transfer-list input[type="text"]'), { target: { value: 'content2' } });
    fireEvent.click(container.querySelector('.c7n-transfer-list-header input[type="checkbox"]'));
    expect(handleSelectChange).toHaveBeenCalledWith(['1'], []);
  });

  it('should transfer just the filtered item after search by input', () => {
    const filterOption = (inputValue, option) => option.description.indexOf(inputValue) > -1;
    const renderFunc = item => item.title;
    const handleChange = jest.fn();
    const ControlledTransfer = () => {
      const [selectedKeys, setSelectedKeys] = React.useState([]);
      return <Transfer {...searchTransferProps} showSearch filterOption={filterOption} render={renderFunc}
        selectedKeys={selectedKeys} onSelectChange={(source, target) => setSelectedKeys([...source, ...target])}
        onChange={handleChange} />;
    };
    const { container } = render(<ControlledTransfer />);
    fireEvent.change(container.querySelector('.c7n-transfer-list input[type="text"]'), { target: { value: 'content2' } });
    fireEvent.click(container.querySelector('.c7n-transfer-list-header input[type="checkbox"]'));
    fireEvent.click(container.querySelectorAll('.c7n-transfer-operation button')[1]);
    expect(handleChange).toHaveBeenCalledWith(['1', '3', '4'], 'right', ['1']);
  });

  it('should check correctly when there is a search text', () => {
    const newProps = { ...listCommonProps };
    delete newProps.targetKeys;
    delete newProps.selectedKeys;
    const handleSelectChange = jest.fn();
    const { container } = render(
      <Transfer
        {...newProps}
        showSearch
        onSelectChange={handleSelectChange}
        render={item => item.title}
      />,
    );
    fireEvent.click(screen.getByText('b').closest('li'));
    expect(handleSelectChange).toHaveBeenLastCalledWith(['b'], []);
    fireEvent.change(container.querySelector('.c7n-transfer-list input[type="text"]'), { target: { value: 'a' } });
    fireEvent.click(container.querySelector('.c7n-transfer-list-header input[type="checkbox"]'));
    expect(handleSelectChange).toHaveBeenLastCalledWith(['b', 'a'], []);
    fireEvent.click(container.querySelector('.c7n-transfer-list-header input[type="checkbox"]'));
    expect(handleSelectChange).toHaveBeenLastCalledWith(['b'], []);
  });

  it('should show sorted targetkey', () => {
    const sortedTargetKeyProps = {
      dataSource: [
        {
          key: 'a',
          title: 'a',
        },
        {
          key: 'b',
          title: 'b',
        },
        {
          key: 'c',
          title: 'c',
        },
      ],
      targetKeys: ['c', 'b'],
      lazy: false,
    };
    const { container } = render(<Transfer {...sortedTargetKeyProps} render={item => item.title} />);
    const target = container.querySelectorAll('.c7n-transfer-list')[1];
    expect(within(target).getAllByRole('listitem').map(item => item.textContent)).toEqual(['c', 'b']);
  });
});
