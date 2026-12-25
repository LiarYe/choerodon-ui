import React from 'react';
import { act, render, screen } from '../../../tests/helpers/test-utils';
import warning from 'choerodon-ui/lib/_util/warning';
import CardCommand from '../CardCommand';

jest.mock('choerodon-ui/lib/_util/warning', () => jest.fn());

const deferred = () => {
  let resolve;
  let reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
};

describe('CardCommand rejected renderer lifecycle', () => {
  beforeEach(() => warning.mockClear());

  const renderPending = pending => {
    const record = { id: 1 };
    const dataSet = {};
    const view = renderCommand => (
      <CardCommand prefixCls="card" buttonDisplay="limit" record={record} dataSet={dataSet} renderCommand={renderCommand} />
    );
    const { container, rerender, unmount } = render(view(() => pending.promise));
    return { container, unmount, updateRenderer: renderer => rerender(view(renderer)) };
  };

  it('reports a current rejection and recovers on the next renderer', async () => {
    const pending = deferred();
    const { container, updateRenderer } = renderPending(pending);
    await act(async () => { pending.reject(new Error('renderer failed')); });
    expect(warning).toHaveBeenCalledTimes(1);
    expect(warning).toHaveBeenCalledWith(false, 'renderer failed');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(container).toBeEmptyDOMElement();
    await act(async () => { updateRenderer(() => [{ children: 'recovered' }]); });
    expect(screen.getByRole('button', { name: 'recovered' })).toBeVisible();
  });

  it('consumes an obsolete rejection without changing the newer result or reporting it', async () => {
    const older = deferred();
    const newer = deferred();
    const { updateRenderer } = renderPending(older);
    await act(async () => { updateRenderer(() => newer.promise); });
    await act(async () => { newer.resolve([{ children: 'newer' }]); });
    await act(async () => { older.reject(new Error('obsolete')); });
    expect(screen.getByRole('button', { name: 'newer' })).toBeVisible();
    expect(warning).not.toHaveBeenCalled();
  });

  it('consumes a rejection after unmount without reporting or updating state', async () => {
    const pending = deferred();
    const { unmount } = renderPending(pending);
    unmount();
    const error = jest.spyOn(console, 'error');
    try {
      await act(async () => { pending.reject(new Error('unmounted')); });
      expect(warning).not.toHaveBeenCalled();
      expect(error).not.toHaveBeenCalled();
    } finally {
      error.mockRestore();
    }
  });
});
