import React from 'react';
import { act, render, screen, within } from '../../../tests/helpers/test-utils';
import Table from '..';

const { Column, ColumnGroup } = Table;

describe('Table', () => {
  it('renders JSX correctly', () => {
    const data = [
      {
        key: '1',
        firstName: 'John',
        lastName: 'Brown',
        age: 32,
      },
      {
        key: '2',
        firstName: 'Jim',
        lastName: 'Green',
        age: 42,
      },
    ];

    render(
      <Table dataSource={data} pagination={false}>
        <ColumnGroup title="Name">
          <Column title="First Name" dataIndex="firstName" key="firstName" />
          <Column title="Last Name" dataIndex="lastName" key="lastName" />
        </ColumnGroup>
        <Column title="Age" dataIndex="age" key="age" />
      </Table>,
    );

    expect(screen.getByRole('columnheader', { name: 'Name' })).toHaveAttribute('colspan', '2');
    expect(within(screen.getByRole('row', { name: 'John Brown 32' })).getAllByRole('cell')).toHaveLength(3);
    expect(screen.getByRole('row', { name: 'Jim Green 42' })).toBeVisible();
  });

  it('updates columns when receiving props', () => {
    const columns = [
      {
        title: 'Name',
        key: 'name',
        dataIndex: 'name',
      },
    ];
    const { rerender } = render(<Table columns={columns} />);
    expect(screen.getByRole('columnheader', { name: 'Name' })).toBeVisible();
    const newColumns = [
      {
        title: 'Title',
        key: 'title',
        dataIndex: 'title',
      },
    ];
    rerender(<Table columns={newColumns} />);
    expect(screen.getByRole('columnheader', { name: 'Title' })).toBeVisible();
    expect(screen.queryByRole('columnheader', { name: 'Name' })).not.toBeInTheDocument();
  });

  it('shows the spinner after its configured delay', () => {
    jest.useFakeTimers();
    try {
      const { container, rerender } = render(<Table loading={{ spinning: false, delay: 500 }} />);
      expect(container.querySelector('.c7n-spin')).not.toBeInTheDocument();
      expect(container.querySelector('.c7n-table-placeholder')).toBeVisible();
      rerender(<Table loading={{ spinning: true, delay: 500 }} />);
      act(() => jest.advanceTimersByTime(499));
      expect(container.querySelector('.c7n-spin')).not.toBeInTheDocument();
      act(() => jest.advanceTimersByTime(1));
      expect(container.querySelector('.c7n-spin')).toBeVisible();
    } finally {
      jest.useRealTimers();
    }
  });
});
