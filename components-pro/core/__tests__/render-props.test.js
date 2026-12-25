import React from 'react';
import { runInAction } from 'mobx';
import { act, render, screen, waitFor } from '../../../tests/helpers/test-utils';
import Skeleton from '../../skeleton';
import Spin from '../../spin';
import Typography from '../../typography';
import DataSet from '../../data-set';

describe('render-only props', () => {
  it.each([
    ['Skeleton', Skeleton, { loading: true }],
    ['Skeleton.Avatar', Skeleton.Avatar, {}],
    ['Skeleton.Button', Skeleton.Button, {}],
    ['Skeleton.Input', Skeleton.Input, {}],
    ['Spin', Spin, { spinning: true }],
  ])('updates the DOM class for %s', (name, Component, props) => {
    const { container, rerender } = render(<Component {...props} className="first" />);
    expect(container.querySelector('.first')).toBeVisible();
    rerender(<Component {...props} className="second" />);
    expect(container.querySelector('.first')).not.toBeInTheDocument();
    expect(container.querySelector('.second')).toBeVisible();
  });

  it.each([
    ['Skeleton', Skeleton, 'loading', '.c7n-skeleton'],
    ['Spin', Spin, 'spinning', '.c7n-spin-spinning'],
  ])('tracks observable DataSet status in %s', async (name, Component, prop, indicator) => {
    const dataSet = new DataSet();
    const show = props => <Component {...{ [prop]: false }} {...props}><span>Content</span></Component>;
    const { container, rerender } = render(show({ dataSet }));
    expect(container.querySelector(indicator)).not.toBeInTheDocument();
    act(() => runInAction(() => { dataSet.status = 'loading'; }));
    expect(container.querySelector(indicator)).toBeInTheDocument();
    rerender(show({}));
    await waitFor(() => expect(container.querySelector(indicator)).not.toBeInTheDocument());
    expect(screen.getByText('Content')).toBeVisible();
  });

  it.each([
    ['Text', Typography.Text], ['Link', Typography.Link], ['Title', Typography.Title], ['Paragraph', Typography.Paragraph],
  ])('renders updated children in Typography.%s', (name, Component) => {
    const { rerender } = render(<Component>First content</Component>);
    expect(screen.getByText('First content')).toBeVisible();
    rerender(<Component>Second content</Component>);
    expect(screen.getByText('Second content')).toBeVisible();
    expect(screen.queryByText('First content')).not.toBeInTheDocument();
  });
});
