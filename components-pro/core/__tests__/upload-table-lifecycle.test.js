import React, { createRef, useContext } from 'react';
import { act, render, renderHook, screen } from '../../../tests/helpers/test-utils';
import Upload from '../../upload/Upload';
import Table from '../../table/Table';
import DataSet from '../../data-set';
import FormContext from '../../form/FormContext';

describe('Upload and Table lifecycle regressions', () => {
  it('updates Upload props, context and form registration while preserving file list semantics', () => {
    const { result: { current: context } } = renderHook(() => useContext(FormContext));
    const firstForm = { addField: jest.fn(), removeField: jest.fn() };
    const nextForm = { addField: jest.fn(), removeField: jest.fn() };
    const makeContext = (prefix, formNode) => ({ ...context, formNode, getProPrefixCls: (suffix, custom) => custom || `${prefix}-${suffix}` });
    const initial = [{ uid: 'initial', name: 'initial.txt' }];
    const ref = createRef();
    const upload = <Upload ref={ref} defaultFileList={initial} accept={['.txt']} action="/first" showUploadList={false}>First</Upload>;
    const firstContext = makeContext('first', firstForm);
    const nextContext = makeContext('second', nextForm);
    const view = (value, child) => <FormContext.Provider value={value}>{child}</FormContext.Provider>;
    const { container, rerender, unmount } = render(view(firstContext, upload));
    const input = () => container.querySelector('input[type="file"]');
    const instance = ref.current;
    try {
      expect(firstForm.addField).toHaveBeenCalledWith(instance);
      expect(input()).toHaveAttribute('accept', '.txt');
      const files = [{ uid: 'next', name: 'next.txt' }, { uid: 'next', name: 'duplicate.txt' }];
      const updated = React.cloneElement(upload, { accept: ['.pdf'], action: '/next', multiple: true, disabled: true, uploadFileList: files }, 'Next');
      rerender(view(firstContext, updated));
      expect(input()).toHaveAttribute('accept', '.pdf');
      expect(input()).toHaveAttribute('action', '/next');
      expect(input()).toHaveAttribute('multiple');
      expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
      expect(instance.fileList.map(file => file.name)).toEqual(['next.txt']);
      rerender(view(nextContext, updated));
      expect(container.querySelector('div.second-upload')).toBeInTheDocument();
      expect(firstForm.removeField).toHaveBeenCalledWith(instance);
      expect(nextForm.addField).toHaveBeenCalledWith(instance);
      rerender(view(nextContext, upload));
      expect(input()).toHaveAttribute('accept', '.txt');
      expect(input()).not.toHaveAttribute('multiple');
      expect(screen.getByRole('button', { name: 'First' })).toBeEnabled();
      expect(instance.fileList.map(file => file.name)).toEqual(['next.txt']);
      rerender(view(nextContext, React.cloneElement(upload, { uploadFileList: [] })));
      expect(instance.fileList).toHaveLength(0);
      nextForm.removeField.mockClear();
      unmount();
      expect(nextForm.removeField).toHaveBeenCalledTimes(1);
      expect(nextForm.removeField).toHaveBeenCalledWith(instance);
    } finally {
      if (ref.current) unmount();
    }
  });

  it.each([
    [true, false, false],
    [true, false, true],
    [false, true, false],
    [false, true, true],
    [true, true, true],
  ])('rebinds create listeners from expanded=%s to %s with dataset replacement=%s', (initialExpanded, nextExpanded, replace) => {
    const first = new DataSet({ paging: false });
    const next = replace ? new DataSet({ paging: false }) : first;
    const ref = createRef();
    const columns = [];
    const view = (dataSet, defaultRowExpanded, className) => <Table ref={ref} dataSet={dataSet} columns={columns} queryBar="none" pagination={false} defaultRowExpanded={defaultRowExpanded} className={className} />;
    const { rerender, unmount } = render(view(first, initialExpanded));
    const instance = ref.current;
    const handler = instance.handleDataSetCreate;
    const listeners = dataSet => (dataSet.events.create || []).filter(([fn]) => fn === handler);
    const expanded = jest.spyOn(instance, 'initDefaultExpandedRows');
    try {
      expect(listeners(first)).toHaveLength(initialExpanded ? 1 : 0);
      rerender(view(next, nextExpanded));
      expect(listeners(next)).toHaveLength(nextExpanded ? 1 : 0);
      if (replace) expect(listeners(first)).toHaveLength(0);
      expanded.mockClear();
      if (replace) {
        first.create({});
        expect(expanded).not.toHaveBeenCalled();
      }
      let record;
      act(() => { record = next.create({}); });
      expect(expanded).toHaveBeenCalledTimes(nextExpanded ? 1 : 0);
      if (nextExpanded) expect(expanded).toHaveBeenCalledWith(record);
      rerender(view(next, nextExpanded, 'updated'));
      expect(listeners(next)).toHaveLength(nextExpanded ? 1 : 0);
      unmount();
      expect(listeners(first)).toHaveLength(0);
      expect(listeners(next)).toHaveLength(0);
      expanded.mockClear();
      first.create({});
      if (replace) next.create({});
      expect(expanded).not.toHaveBeenCalled();
    } finally {
      if (ref.current) unmount();
      expanded.mockRestore();
    }
  });

  it.each([{ editMode: 'inline' }, { clipboard: { copy: true } }])('preserves independent create subscription for %j', props => {
    const dataSet = new DataSet({ paging: false });
    const ref = createRef();
    const columns = [];
    const view = defaultRowExpanded => <Table {...props} ref={ref} dataSet={dataSet} columns={columns} queryBar="none" pagination={false} defaultRowExpanded={defaultRowExpanded} />;
    const { rerender, unmount } = render(view(true));
    const handler = ref.current.handleDataSetCreate;
    const listeners = () => (dataSet.events.create || []).filter(([fn]) => fn === handler);
    try {
      rerender(view(false));
      expect(listeners()).toHaveLength(1);
      unmount();
      expect(listeners()).toHaveLength(0);
    } finally {
      if (ref.current) unmount();
    }
  });
});
