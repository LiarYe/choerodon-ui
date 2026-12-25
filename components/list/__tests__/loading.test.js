import React from 'react';
import { render } from '../../../tests/helpers/test-utils';
import List from '..';
import Icon from '../../icon';

describe('List', () => {
  it('renders empty loading', () => {
    const loading = {
      spinning: true,
    };
    const wrapper = render(
      <List loading={loading} dataSource={[]} renderItem={item => <List.Item key={item} />} />,
    );
    expect(wrapper.container.querySelector('.c7n-list-empty-text')).not.toBeInTheDocument();
  });

  it('renders object loading', () => {
    const loading = {
      spinning: true,
    };
    const wrapper = render(
      <List loading={loading} dataSource={[1]} renderItem={item => <List.Item key={item} />} />,
    );
    expect(wrapper.container.querySelector('.c7n-spin-spinning')).toBeInTheDocument();
  });

  it('renders object loading with indicator', () => {
    const c7nIcon = <Icon type="loading" style={{ fontSize: 24 }} />;

    const loading = {
      spinning: true,
      indicator: c7nIcon,
    };
    const wrapper = render(
      <List loading={loading} dataSource={[1]} renderItem={item => <List.Item key={item} />} />,
    );
    expect(wrapper.container.querySelector('.icon-loading')).toBeInTheDocument();
  });
});
