import React from 'react';
import { render } from '../../../tests/helpers/test-utils';
import List from '..';

describe('List', () => {
  it('renders empty list', () => {
    const wrapper = render(<List dataSource={[]} renderItem={() => <List.Item />} />);
    expect(wrapper.container.firstChild).toMatchSnapshot();
  });
});
