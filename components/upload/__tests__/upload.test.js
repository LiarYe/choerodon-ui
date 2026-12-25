import React, { createRef } from 'react';
import { act, fireEvent, render, screen, userEvent, waitFor } from '../../../tests/helpers/test-utils';
import Upload from '..';

const pickFile = container => fireEvent.change(container.querySelector('input[type="file"]'), {
  target: { files: [new File(['content'], 'foo.png', { type: 'image/png' })] },
});

describe('Upload', () => {
  it('resolves refs inside Upload when the parent mounts', () => {
    const ref = createRef();
    const handleMount = jest.fn();
    class App extends React.Component {
      componentDidMount() {
        handleMount(ref.current);
      }

      render() {
        return <Upload supportServerRender={false}><input ref={ref} aria-label="Child input" /></Upload>;
      }
    }
    render(<App />);
    expect(handleMount).toHaveBeenCalledWith(screen.getByRole('textbox', { name: 'Child input' }));
  });

  it('waits for beforeUpload before collecting upload data and starting a request', async () => {
    let allowUpload;
    const beforeUpload = jest.fn(() => new Promise(resolve => { allowUpload = resolve; }));
    const data = jest.fn(() => ({ category: 'test' }));
    const customRequest = jest.fn();
    const { container } = render(<Upload beforeUpload={beforeUpload} action="/upload" data={data} customRequest={customRequest}><button type="button">Upload</button></Upload>);
    pickFile(container);
    await waitFor(() => expect(beforeUpload).toHaveBeenCalledWith(expect.objectContaining({ name: 'foo.png' }), expect.any(Array)));
    expect(data).not.toHaveBeenCalled();
    expect(customRequest).not.toHaveBeenCalled();
    await act(async () => { allowUpload(true); });
    await waitFor(() => expect(customRequest).toHaveBeenCalledWith(expect.objectContaining({
      action: '/upload', data: { category: 'test' }, file: expect.objectContaining({ name: 'foo.png' }),
    })));
  });

  it('keeps the selected file in the list when beforeUpload returns false without starting a request', async () => {
    const customRequest = jest.fn();
    const data = jest.fn();
    const onChange = jest.fn();
    const { container } = render(<Upload data={data} onChange={onChange} beforeUpload={() => false} customRequest={customRequest}><button type="button">Upload</button></Upload>);
    await userEvent.upload(container.querySelector('input[type="file"]'), new File(['content'], 'foo.png'));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ fileList: [expect.objectContaining({ name: 'foo.png' })] }));
    expect(screen.getByText('foo.png')).toBeVisible();
    expect(data).not.toHaveBeenCalled();
    expect(customRequest).not.toHaveBeenCalled();
  });

  it('uploads when beforeUpload returns undefined', async () => {
    const data = jest.fn();
    const customRequest = jest.fn();
    const { container } = render(<Upload action="/upload" beforeUpload={() => undefined} data={data} customRequest={customRequest}><button type="button">Upload</button></Upload>);
    pickFile(container);
    await waitFor(() => expect(customRequest).toHaveBeenCalledTimes(1));
    expect(data).toHaveBeenCalledWith(expect.objectContaining({ name: 'foo.png' }));
  });
});
