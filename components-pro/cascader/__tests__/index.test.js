import React from 'react';
import { fireEvent, render, screen } from '../../../tests/helpers/test-utils';
import Cascader from '..';
import DataSet from '../../data-set';

function createDataSet() {
  const options = new DataSet({
    data: [
      { id: 7, parentId: 2, text: '员工管理' },
      { id: 73, parentId: 2, text: '组织管理' },
      { id: 2, text: '组织架构' },
    ],
    parentField: 'parentId',
    idField: 'id',
    fields: [{ name: 'id', type: 'string' }, { name: 'parentId', type: 'string' }],
  });
  return new DataSet({
    autoCreate: true,
    fields: [{ name: 'department', type: 'string', textField: 'text', valueField: 'id', options, defaultValue: ['2', '7'] }],
  });
}

describe('Pro Cascader DataSet binding', () => {
  it('displays the label path for the DataSet value', () => {
    const dataSet = createDataSet();
    render(<Cascader dataSet={dataSet} name="department" />);
    expect(screen.getByRole('textbox')).toHaveValue('组织架构/员工管理');
    expect(dataSet.current.get('department')).toEqual(['2', '7']);
  });

  it('renders siblings in the popup and commits the selected path to the DataSet', async () => {
    const dataSet = createDataSet();
    render(<Cascader dataSet={dataSet} name="department" />);
    fireEvent.click(screen.getByRole('textbox'));
    expect(await screen.findByText('组织架构')).toBeVisible();
    expect(screen.getByText('员工管理')).toBeVisible();
    fireEvent.click(screen.getByText('组织管理'));
    expect(dataSet.current.get('department')).toEqual(['2', '73']);
    expect(screen.getByRole('textbox')).toHaveValue('组织架构/组织管理');
  });
});
