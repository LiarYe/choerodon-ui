import React from 'react';
import noop from 'lodash/noop';
import { fireEvent, render } from '../../../tests/helpers/test-utils';
import Table from '..';

describe('Table.pagination', () => {
  const columns = [
    {
      title: 'Name',
      dataIndex: 'name',
    },
  ];

  const data = [
    { key: 0, name: 'Jack' },
    { key: 1, name: 'Lucy' },
    { key: 2, name: 'Tom' },
    { key: 3, name: 'Jerry' },
  ];

  const pagination = { className: 'my-page', pageSize: 2 };

  function createTable(props) {
    return <Table columns={columns} dataSource={data} pagination={pagination} {...props} />;
  }

  function setup(initial = {}) {
    let props = initial;
    const view = render(createTable(props));
    return { ...view, update: patch => {
      props = { ...props, ...patch };
      view.rerender(createTable(props));
    } };
  }

  function renderedNames(wrapper) {
    return Array.from(wrapper.container.querySelectorAll('tbody tr[data-row-key]'), row => row.cells[0].textContent);
  }

  it('renders pagination correctly', () => {
    const wrapper = render(createTable());
    expect(wrapper.container.querySelector('.c7n-pagination-total-text')).toHaveTextContent('1 - 2 / 4');
    expect(renderedNames(wrapper)).toEqual(['Jack', 'Lucy']);
  });

  it('should not show pager if pagination.hideOnSinglePage is true and only 1 page', () => {
    const wrapper = setup({ pagination: { pageSize: 3, hideOnSinglePage: true } });
    expect(wrapper.container.querySelectorAll('.c7n-pagination')).toHaveLength(1);
    wrapper.update({ pagination: { pageSize: 3, hideOnSinglePage: false } });
    expect(wrapper.container.querySelectorAll('.c7n-pagination')).toHaveLength(1);
    wrapper.update({ pagination: { pageSize: 4, hideOnSinglePage: true } });
    expect(wrapper.container.querySelectorAll('.c7n-pagination')).toHaveLength(0);
    wrapper.update({ pagination: { pageSize: 4, hideOnSinglePage: false } });
    expect(wrapper.container.querySelectorAll('.c7n-pagination')).toHaveLength(1);
    wrapper.update({ pagination: { pageSize: 5, hideOnSinglePage: true } });
    expect(wrapper.container.querySelectorAll('.c7n-pagination')).toHaveLength(0);
    wrapper.update({ pagination: { pageSize: 5, hideOnSinglePage: false } });
    expect(wrapper.container.querySelectorAll('.c7n-pagination')).toHaveLength(1);
  });

  it('paginate data', () => {
    const wrapper = setup();

    expect(renderedNames(wrapper)).toEqual(['Jack', 'Lucy']);
    fireEvent.click(wrapper.container.querySelector('.c7n-pagination-next'));
    expect(renderedNames(wrapper)).toEqual(['Tom', 'Jerry']);
  });

  it('repaginates when pageSize change', () => {
    const wrapper = setup();

    wrapper.update({ pagination: { pageSize: 1 } });
    expect(renderedNames(wrapper)).toEqual(['Jack']);
  });

  it('fires change event', () => {
    const handleChange = jest.fn();
    const handlePaginationChange = jest.fn();
    const wrapper = render(
      createTable({
        pagination: { ...pagination, onChange: handlePaginationChange, onShowSizeChange: noop },
        onChange: handleChange,
      }),
    );

    fireEvent.click(wrapper.container.querySelector('.c7n-pagination-next'));

    expect(handleChange).toHaveBeenCalledWith(
      {
        className: 'my-page',
        current: 2,
        pageSize: 2,
        size: 'default',
      },
      {},
      {},
      [],
    );

    expect(handlePaginationChange).toHaveBeenCalledWith(2, 2);
  });

  // https://codepen.io/afc163/pen/dVeNoP?editors=001
  it('should have pager when change pagination from false to undefined', () => {
    const wrapper = setup({ pagination: false });
    expect(wrapper.container.querySelectorAll('.c7n-pagination')).toHaveLength(0);
    wrapper.update({ pagination: undefined });
    expect(wrapper.container.querySelectorAll('.c7n-pagination')).toHaveLength(1);
    expect(wrapper.container.querySelector('.c7n-pagination-total-text')).toHaveTextContent('1 - 4 / 4');
  });

  // https://codepen.io/afc163/pen/pWVRJV?editors=001
  it('should display pagination as prop pagination change between true and false', () => {
    const wrapper = setup();
    expect(wrapper.container.querySelectorAll('.c7n-pagination')).toHaveLength(1);
    expect(wrapper.container.querySelector('.c7n-pagination-total-text')).toHaveTextContent('1 - 2 / 4');
    wrapper.update({ pagination: false });
    expect(wrapper.container.querySelectorAll('.c7n-pagination')).toHaveLength(0);
    wrapper.update({ pagination });
    expect(wrapper.container.querySelectorAll('.c7n-pagination')).toHaveLength(1);
    expect(wrapper.container.querySelector('.c7n-pagination-total-text')).toHaveTextContent('1 - 2 / 4');
    fireEvent.click(wrapper.container.querySelector('.c7n-pagination-next'));
    expect(renderedNames(wrapper)).toEqual(['Tom', 'Jerry']);
    wrapper.update({ pagination: false });
    expect(wrapper.container.querySelectorAll('.c7n-pagination')).toHaveLength(0);
    wrapper.update({ pagination: true });
    expect(wrapper.container.querySelectorAll('.c7n-pagination')).toHaveLength(1);
    expect(wrapper.container.querySelector('.c7n-pagination-total-text')).toHaveTextContent('1 - 4 / 4'); // pageSize will be 10
    expect(renderedNames(wrapper)).toEqual(['Jack', 'Lucy', 'Tom', 'Jerry']);
  });

  it('change to correct page when data source changes', () => {
    const wrapper = setup({ pagination: { pageSize: 1 } });
    fireEvent.click(wrapper.container.querySelector('.c7n-pagination-next'));
    wrapper.update({ dataSource: [data[0]] });
    expect(wrapper.container.querySelector('.c7n-pagination-total-text')).toHaveTextContent('1 - 1 / 1');
  });

  it('specify the position of pagination', () => {
    const wrapper = setup({ pagination: { position: 'top' } });
    const layout = () => Array.from(wrapper.container.querySelector('.c7n-spin-container').children)
      .filter(child => child.matches('.c7n-pagination, .c7n-table'))
      .map(child => child.matches('.c7n-pagination') ? 'pager' : 'table');
    expect(layout()).toEqual(['pager', 'table']);
    wrapper.update({ pagination: { position: 'bottom' } });
    expect(layout()).toEqual(['table', 'pager']);
    wrapper.update({ pagination: { position: 'both' } });
    expect(layout()).toEqual(['pager', 'table', 'pager']);
  });
});
