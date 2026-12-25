import React from 'react';
import { render, fireEvent } from '../../../tests/helpers/test-utils';
import Layout from '..';

const { Sider, Content } = Layout;

describe('Layout', () => {
  it('detect the sider as children', async () => {
    const wrapper = render(
      <Layout>
        <Sider>Sider</Sider>
        <Content>Content</Content>
      </Layout>,
    );
    expect(wrapper.container.firstChild).toHaveClass('c7n-layout-has-sider');
  });

  it('detect the sider inside the children', async () => {
    const wrapper = render(
      <Layout>
        <div>
          <Sider>Sider</Sider>
        </div>
        <Content>Content</Content>
      </Layout>,
    );
    expect(wrapper.container.firstChild).toHaveClass('c7n-layout-has-sider');
  });

  it('detect c7n-layout-sider-has-trigger class in sider when c7n-layout-sider-trigger div tag exists', async () => {
    const wrapper = render(
      <Layout>
        <div>
          <Sider collapsible>Sider</Sider>
        </div>
        <Content>Content</Content>
      </Layout>,
    );
    const sider = wrapper.container.querySelector('.c7n-layout-sider');
    expect(sider).toHaveClass('c7n-layout-sider-has-trigger');
    fireEvent.click(wrapper.container.querySelector('.c7n-layout-sider-trigger'));
    expect(sider).toHaveClass('c7n-layout-sider-collapsed');
  });
});
