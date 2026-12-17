import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import ImageCrop from '..';
import Upload from '../../upload';

const imageData = 'data:image/png;base64,AA==';

describe('ImageCrop modal lifecycle', () => {
  let images;

  beforeEach(() => {
    images = [];
    jest.spyOn(window, 'Image').mockImplementation(() => {
      const image = document.createElement('img');
      images.push(image);
      return image;
    });
    jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage: jest.fn() });
    jest.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(imageData);
    jest.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(callback => {
      callback(new Blob([], { type: 'image/png' }));
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('reopens the same controlled image after both confirmation and cancellation', () => {
    const onOk = jest.fn();
    const onCancel = jest.fn();
    const crop = modalVisible => (
      <ImageCrop
        src={imageData}
        modalVisible={modalVisible}
        onOk={onOk}
        onCancel={onCancel}
        serverCrop
        modalOk="Confirm crop"
        modalCancel="Cancel crop"
      />
    );
    const { rerender } = render(crop(false));
    const setVisible = modalVisible => rerender(crop(modalVisible));
    const open = () => {
      setVisible(true);
      act(() => images[images.length - 1].dispatchEvent(new Event('load')));
      expect(screen.getByText('Confirm crop')).toBeTruthy();
    };

    open();
    fireEvent.click(screen.getByText('Confirm crop'));
    expect(onOk).toHaveBeenCalledWith(expect.objectContaining({ url: imageData, blob: expect.any(Blob) }));
    expect(screen.queryByText('Confirm crop')).toBeNull();
    setVisible(false);

    open();
    fireEvent.click(screen.getByText('Cancel crop'));
    expect(onCancel).toHaveBeenCalled();
    expect(screen.queryByText('Confirm crop')).toBeNull();
    setVisible(false);

    open();
    expect(onOk).toHaveBeenCalledTimes(1);
  });

  it('ignores a pending load after hiding the controlled modal', () => {
    const onOk = jest.fn();
    const { rerender } = render(<ImageCrop src={imageData} onOk={onOk} />);
    const [pendingImage] = images;
    rerender(<ImageCrop src={imageData} onOk={onOk} modalVisible={false} />);
    expect(pendingImage.onload).toBeNull();
    act(() => pendingImage.dispatchEvent(new Event('load')));
    expect(HTMLCanvasElement.prototype.toDataURL).not.toHaveBeenCalled();
  });

  it('loads upload images from file selection, not from the src prop', async () => {
    const { container } = render(
      <ImageCrop src={imageData} onOk={jest.fn()} modalOk="Confirm crop" modalCancel="Cancel crop">
        <Upload><button type="button">Upload</button></Upload>
      </ImageCrop>,
    );
    expect(images).toHaveLength(0);
    const input = container.querySelector('input[type="file"]');
    fireEvent.change(input, { target: { files: [new File(['image'], 'crop.png', { type: 'image/png' })] } });
    expect(await screen.findByText('Confirm crop')).toBeTruthy();
    fireEvent.click(screen.getByText('Cancel crop'));
    expect(screen.queryByText('Confirm crop')).toBeNull();
  });
});
