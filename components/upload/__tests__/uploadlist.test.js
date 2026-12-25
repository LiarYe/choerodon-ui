import React from 'react';
import { act, fireEvent, render, screen, userEvent, waitFor, within } from '../../../tests/helpers/test-utils';
import Upload from '..';
import Form from '../../form';

const files = [
  { uid: -1, name: 'first.png', status: 'done', url: 'https://example.com/first.png', thumbUrl: 'https://example.com/thumb.png' },
  { uid: -2, name: 'second.png', status: 'done', url: 'https://example.com/second.png', thumbUrl: 'https://example.com/thumb2.png' },
];
const chooseFile = container => userEvent.upload(
  container.querySelector('input[type="file"]'),
  new File(['example'], 'new.png', { type: 'image/png' }),
);

async function removeFile(item) {
  fireEvent.click(within(item).getByTitle('Remove file'));
  fireEvent.click(await screen.findByRole('button', { name: 'OK' }));
  await waitFor(() => expect(item).not.toBeInTheDocument());
}

describe('Upload List', () => {
  it('uses the thumbnail URL for the image and the file URL for its link', () => {
    render(<Upload defaultFileList={files} listType="picture" />);
    files.forEach(file => {
      const image = screen.getByAltText(file.name);
      expect(image).toHaveAttribute('src', file.thumbUrl);
      expect(image.closest('a')).toHaveAttribute('href', file.url);
    });
  });

  it('removes the file with UID 0 even when another file has the same name', async () => {
    const onChange = jest.fn();
    const [first, second] = files.map((file, uid) => ({ ...file, uid, name: 'same.png' }));
    render(<Upload defaultFileList={[first, second]} onChange={onChange} />);
    const item = screen.getAllByRole('link', { name: 'same.png' })[0].closest('.c7n-upload-list-item');
    await removeFile(item);
    expect(screen.getByRole('link', { name: 'same.png' })).toHaveAttribute('href', second.url);
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({
      fileList: [expect.objectContaining({ uid: 1 })],
    }));
  });

  it.each(['done', 'error'])('renders uploading and then %s after the request resolves', async status => {
    const statuses = [];
    const onChange = ({ file }) => statuses.push(file.status);
    const customRequest = jest.fn();
    const { container } = render(<Upload action="/upload" customRequest={customRequest} onChange={onChange} />);
    await chooseFile(container);
    await waitFor(() => expect(customRequest).toHaveBeenCalledTimes(1));
    expect(screen.getByText('new.png').closest('.c7n-upload-list-item')).toHaveClass('c7n-upload-list-item-uploading');
    const [{ file, onSuccess, onError }] = customRequest.mock.calls[0];
    act(() => {
      if (status === 'done') onSuccess({ ok: true }, file);
      else onError(new Error('Upload failed'));
    });
    expect(statuses).toEqual(['uploading', status]);
    expect(screen.getByText('new.png').closest('.c7n-upload-list-item')).toHaveClass(`c7n-upload-list-item-${status}`);
  });

  it('retains existing files when beforeUpload prevents the new request', async () => {
    const onChange = jest.fn();
    const { container } = render(<Upload defaultFileList={files} beforeUpload={() => false} onChange={onChange} />);
    await chooseFile(container);
    expect(await screen.findByText('new.png')).toBeVisible();
    files.forEach(file => expect(screen.getByText(file.name)).toBeVisible());
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ fileList: expect.arrayContaining([
      expect.objectContaining({ uid: -1 }),
      expect.objectContaining({ uid: -2 }),
      expect.objectContaining({ name: 'new.png' }),
    ]) }));
  });

  it('updates required form validation after a file is chosen', async () => {
    const onValidation = jest.fn();
    const App = Form.create()(({ form }) => (
      <Form onSubmit={() => form.validateFields(onValidation)}>
        <Form.Item>
          {form.getFieldDecorator('file', {
            valuePropName: 'fileList',
            getValueFromEvent: event => event.fileList,
            rules: [{ required: true, message: 'File required' }],
          })(<Upload beforeUpload={() => false} />)}
        </Form.Item>
      </Form>
    ));
    const { container } = render(<App />);
    fireEvent.submit(container.querySelector('form'));
    await waitFor(() => expect(onValidation.mock.lastCall[0]).toHaveProperty('file'));
    await chooseFile(container);
    expect(await screen.findByText('new.png')).toBeVisible();
    fireEvent.submit(container.querySelector('form'));
    await waitFor(() => expect(onValidation.mock.lastCall[0]).toBeNull());
  });

  it('passes the selected file to onPreview', () => {
    const onPreview = jest.fn();
    render(<Upload listType="picture-card" defaultFileList={files} onPreview={onPreview} />);
    screen.getAllByTitle('Preview file').forEach(action => fireEvent.click(action));
    expect(onPreview.mock.calls.map(([file]) => file.uid)).toEqual([-1, -2]);
  });

  it('calls onRemove after confirmation and updates the list', async () => {
    const onRemove = jest.fn();
    const onChange = jest.fn();
    render(<Upload listType="picture-card" defaultFileList={files} onRemove={onRemove} onChange={onChange} />);
    for (const file of files) {
      // Each removal must finish closing the confirmation before the next one starts.
      // eslint-disable-next-line no-await-in-loop
      await removeFile(screen.getByAltText(file.name).closest('.c7n-upload-list-item'));
      expect(onRemove).toHaveBeenLastCalledWith(expect.objectContaining({ uid: file.uid }));
    }
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ fileList: [] }));
  });

  it('shows a file icon for an archive without rendering an image', () => {
    const archive = { uid: -3, name: 'archive.zip', type: 'application/zip', url: 'https://example.com/archive.zip', thumbUrl: 'data:application/zip;base64,UEsDBAo=' };
    const { container } = render(<Upload listType="picture" defaultFileList={[archive]} />);
    expect(screen.getByText(archive.name)).toBeVisible();
    expect(container.querySelector('.c7n-upload-list-item-thumbnail .icon-insert_drive_file')).toBeInTheDocument();
    expect(screen.queryByAltText(archive.name)).not.toBeInTheDocument();
  });
});
