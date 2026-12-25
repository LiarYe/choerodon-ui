import React from 'react';
import { act, render, screen, waitFor } from '../../../tests/helpers/test-utils';
import mountTest from '../../../tests/helpers/mountTest';
import DataSet from '../../data-set';
import Skeleton from '..';

mountTest(Skeleton);

it('shows its placeholder while a DataSet query is pending and restores the content', async () => {
  let resolve;
  const response = new Promise(done => { resolve = done; });
  const axios = jest.fn(() => response);
  const dataSet = new DataSet({ axios, queryUrl: '/tree.mock' });
  const { container } = render(
    <Skeleton dataSet={dataSet} skeletonTitle={false} active avatar paragraph={{ rows: 4 }}>
      <span>Loaded article</span>
    </Skeleton>,
  );
  expect(screen.getByText('Loaded article')).toBeVisible();
  let request;
  await act(async () => { request = dataSet.query(); });
  await waitFor(() => expect(axios).toHaveBeenCalledTimes(1));
  expect(screen.queryByText('Loaded article')).not.toBeInTheDocument();
  expect(container.querySelector('.c7n-skeleton-active')).toBeInTheDocument();
  expect(container.querySelectorAll('.c7n-skeleton-paragraph li')).toHaveLength(4);
  await act(async () => {
    resolve({ data: { rows: [], total: 0 } });
    await request;
  });
  expect(screen.getByText('Loaded article')).toBeVisible();
  expect(container.querySelector('.c7n-skeleton-content')).not.toBeInTheDocument();
});
