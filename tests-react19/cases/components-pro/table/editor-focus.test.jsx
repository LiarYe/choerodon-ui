import React from 'react';
import { act, fireEvent, waitFor } from '@testing-library/react';
import TextField from 'choerodon-ui/pro/lib/text-field';
import DataSet from 'choerodon-ui/pro/lib/data-set';
import Table from 'choerodon-ui/pro/lib/table';
import { render } from '../../../shared/render';

afterEach(() => jest.restoreAllMocks());

it('focuses the floating editor the first time a cell receives focus', async () => {
  const dataSet = new DataSet({
    selection: false,
    fields: [{ name: 'title', type: 'string' }],
    data: [{ title: 'Alpha' }],
  });
  const { container, getByText } = render(
    <Table dataSet={dataSet} queryBar="none" pagination={false}>
      <Table.Column name="title" editor />
    </Table>,
  );
  const cell = getByText('Alpha').closest('[tabindex="0"]');
  jest.spyOn(cell, 'offsetParent', 'get').mockReturnValue(cell.parentElement);

  act(() => cell.focus());

  const input = await waitFor(() => {
    const editorInput = container.querySelector('.c7n-pro-table-editor input');
    expect(editorInput).not.toBeNull();
    return editorInput;
  });
  expect(input.value).toBe('Alpha');
  expect(document.activeElement).toBe(input);
});

it.each([false, true])('keeps focus when Enter and Shift+Enter switch rows (replace editor: %s)', async (replaceEditor) => {
  const dataSet = new DataSet({
    selection: false,
    fields: [{ name: 'title', type: 'string' }],
    data: [{ title: 'Alpha' }, { title: 'Beta' }],
  });
  const { container, getByText } = render(
    <Table dataSet={dataSet} queryBar="none" pagination={false} editorNextKeyEnterDown>
      <Table.Column name="title" editor={(record) => <TextField key={replaceEditor ? record.id : undefined} />} />
    </Table>,
  );
  const cell = getByText('Alpha').closest('[tabindex="0"]');
  jest.spyOn(cell, 'offsetParent', 'get').mockReturnValue(cell.parentElement);
  act(() => cell.focus());

  const focusedEditor = (value) => waitFor(() => {
    const input = container.querySelector('.c7n-pro-table-editor input');
    expect(input?.value).toBe(value);
    expect(document.activeElement).toBe(input);
    return input;
  });
  const firstInput = await focusedEditor('Alpha');
  fireEvent.keyDown(firstInput, { key: 'Enter', keyCode: 13 });
  const secondInput = await focusedEditor('Beta');
  if (replaceEditor) {
    expect(secondInput).not.toBe(firstInput);
  } else {
    expect(secondInput).toBe(firstInput);
  }
  fireEvent.keyDown(secondInput, { key: 'Enter', keyCode: 13, shiftKey: true });
  await focusedEditor('Alpha');
});
