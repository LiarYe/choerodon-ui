import React from 'react';
import { act, fireEvent, render, screen, userEvent, waitFor } from '../../../tests/helpers/test-utils';
import { setup, teardown } from './mock';
import Upload from '..';

const props = {
  action: 'http://upload.com/',
  multiple: true,
  accept: ['.deb', '.txt', '.pdf', 'image/*'],
  uploadImmediately: false,
};
const fileInput = container => container.querySelector('input[type="file"]');
const file = () => new File(['foo'], 'foo.txt', { type: 'text/plain' });

describe('Pro Upload', () => {
  beforeEach(setup);
  afterEach(teardown);

  it('describes the manual upload action in its tooltip', async () => {
    const { container } = render(<Upload {...props} />);
    fireEvent.mouseEnter(container.querySelector('.c7n-pro-btn-icon-only'));
    expect(await screen.findByText('Click to Upload')).toBeVisible();
  });

  it('configures the native chooser and opens it from the selection button', () => {
    const { container } = render(<Upload {...props} />);
    const chooser = fileInput(container);
    const click = jest.spyOn(chooser, 'click');
    expect(chooser).toHaveAttribute('accept', '.deb,.txt,.pdf,image/*');
    expect(chooser).toHaveAttribute('multiple');
    fireEvent.click(screen.getAllByRole('button')[0]);
    expect(click).toHaveBeenCalledTimes(1);
    expect(chooser).not.toBeVisible();
  });

  it('reports the selected file for immediate upload', async () => {
    const onFileChange = jest.fn();
    const { container } = render(<Upload {...props} uploadImmediately onFileChange={onFileChange} />);
    const originalCreateObjectURL = URL.createObjectURL;
    URL.createObjectURL = jest.fn(() => 'blob:upload-test');
    try {
      await userEvent.upload(fileInput(container), file());
    } finally {
      if (originalCreateObjectURL) URL.createObjectURL = originalCreateObjectURL;
      else delete URL.createObjectURL;
    }
    await waitFor(() => expect(onFileChange).toHaveBeenCalledWith([expect.objectContaining({ name: 'foo.txt' })]));
    expect(screen.getByText('foo.txt')).toBeInTheDocument();
  });

  it('ignores success, progress and failure events for a file no longer in the list', () => {
    const ref = React.createRef();
    const onUploadSuccess = jest.fn();
    const onUploadProgress = jest.fn();
    const onUploadError = jest.fn();
    render(<Upload {...props} ref={ref} defaultFileList={[{ uid: 'retained', name: 'retained.txt', type: 'text/plain' }]}
      onUploadSuccess={onUploadSuccess} onUploadProgress={onUploadProgress} onUploadError={onUploadError} />);
    const missingFile = { uid: 'missing', name: 'missing.txt' };
    act(() => {
      ref.current.handleSuccess(200, {}, missingFile);
      ref.current.handleProgress(50, missingFile);
      ref.current.handleError(new Error('late response'), '', {}, missingFile);
    });
    expect(onUploadSuccess).not.toHaveBeenCalled();
    expect(onUploadProgress).not.toHaveBeenCalled();
    expect(onUploadError).not.toHaveBeenCalled();
    expect(screen.getByText('retained.txt')).toBeInTheDocument();
    expect(screen.queryByText('missing.txt')).not.toBeInTheDocument();
  });
});
