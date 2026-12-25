import React, { createRef } from 'react';
import { act, render } from '../../../tests/helpers/test-utils';
import { runInAction } from 'mobx';
import Table from '../Table';
import DataSet from '../../data-set';
import TextField from '../../text-field';

describe('TableEditor render commits', () => {
  it('preserves a mounted editor and resets an absent non-inline editor only after commit', () => {
    const dataSet = new DataSet({ fields: [{ name: 'name', type: 'string' }], data: [{ name: 'first' }] });
    const ref = createRef();
    const columns = [{ name: 'name', editor: () => <TextField /> }];
    const view = pristine => <Table ref={ref} dataSet={dataSet} columns={columns} queryBar="none" pagination={false} pristine={pristine} />;
    const { container, rerender, unmount } = render(view(false));
    try {
      const editor = ref.current.tableStore.editors.get('name');
      act(() => runInAction(() => { editor.rendered = true; }));
      expect(editor.rendered).toBe(true);
      expect(editor.wrap).not.toBeNull();
      expect(container.querySelector('input')).toBeInTheDocument();
      const originalProps = editor.props;
      editor.props = { ...originalProps, column: { name: 'name', editor: false } };
      expect(editor.render()).toBeNull();
      expect(editor.rendered).toBe(true);
      editor.props = originalProps;
      rerender(view(true));
      expect(editor.rendered).toBe(false);
      expect(editor.wrap).toBeNull();
      rerender(view(false));
      act(() => runInAction(() => { editor.rendered = true; }));
      expect(editor.rendered).toBe(true);
      expect(editor.wrap).not.toBeNull();
    } finally {
      unmount();
    }
  });

  it('keeps the rendered flag for inline editing when no editor is output', () => {
    const dataSet = new DataSet({ fields: [{ name: 'name' }], data: [{ name: 'first' }] });
    const ref = createRef();
    const columns = [{ name: 'name', editor: () => <TextField /> }];
    const view = pristine => <Table ref={ref} dataSet={dataSet} editMode="inline" columns={columns} queryBar="none" pagination={false} pristine={pristine} />;
    const { rerender, unmount } = render(view(false));
    try {
      const editor = ref.current.tableStore.editors.get('name');
      act(() => runInAction(() => { editor.rendered = true; }));
      rerender(view(true));
      expect(editor.rendered).toBe(true);
      expect(editor.wrap).toBeNull();
    } finally {
      unmount();
    }
  });
});
