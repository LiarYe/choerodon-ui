import isEqual from 'lodash/isEqual';
import { transformZoomData } from '../../_util/DocumentUtils';

class ImageData {

  constructor(dataUrl, type) {
    // @ts-ignore
    this.dataUrl = dataUrl;
    // @ts-ignore
    this.type = type;
  }

  /* minify the image
  */
  minify(options = {}) {
    return new Promise((resolve, reject) => {
      // @ts-ignore
      const maxWidth = options.maxWidth || 800;
      // @ts-ignore
      const maxHeight = options.maxHeight || 800;
      // @ts-ignore
      const quality = options.quality || .8;
      // @ts-ignore
      if (!this.dataUrl) {
        return reject({ message: '[error] QuillImageDropAndPaste: Fail to minify the image, dataUrl should not be empty.' });
      }
      const image = new Image();
      image.onload = () => {
        const width = image.width;
        const height = image.height;
        if (width > height) {
          if (width > maxWidth) {
            image.height = height * maxWidth / width;
            image.width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            image.width = width * maxHeight / height;
            image.height = maxHeight;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = image.width;
        canvas.height = image.height;
        var ctx = canvas.getContext('2d');
        // @ts-ignore
        ctx.drawImage(image, 0, 0, image.width, image.height);
        // @ts-ignore
        const canvasType = this.type || 'image/png';
        const canvasDataUrl = canvas.toDataURL(canvasType, quality);
        resolve(new ImageData(canvasDataUrl, canvasType));
      };
      // @ts-ignore
      image.src = this.dataUrl;
    });

  }

  /* convert blob to file
  */
  toFile(filename) {
    if (!window.File) {
      console.error('[error] QuillImageDropAndPaste: Your browser didnot support File API.');
      return null;
    }
    // @ts-ignore
    return new File([this.toBlob()], filename, { type: this.type });
  }

  /* convert dataURL to blob
  */
  toBlob() {
    // @ts-ignore
    const base64 = this.dataUrl.replace(/^[^,]+,/, '');
    const buff = this.binaryStringToArrayBuffer(atob(base64));
    // @ts-ignore
    return this.createBlob([buff], { type: this.type });
  }

  /* generate array buffer from binary string
  */
  binaryStringToArrayBuffer(binary) {
    const len = binary.length;
    const buffer = new ArrayBuffer(len);
    const arr = new Uint8Array(buffer);
    let i = -1;
    while (++i < len) arr[i] = binary.charCodeAt(i);
    return buffer;
  }

  /* create blob
  */
  createBlob(parts = [], properties = {}) {
    if (typeof properties === 'string') properties = { type: properties };
    try {
      return new Blob(parts, properties);
    } catch (e) {
      if (e.name !== 'TypeError') throw e;
      // @ts-ignore
      const Builder = typeof BlobBuilder !== 'undefined'
        // @ts-ignore
        ? BlobBuilder : typeof MSBlobBuilder !== 'undefined'
          // @ts-ignore
          ? MSBlobBuilder : typeof MozBlobBuilder !== 'undefined'
            // @ts-ignore
            ? MozBlobBuilder : WebKitBlobBuilder;
      const builder = new Builder();
      for (let i = 0; i < parts.length; i++) builder.append(parts[i]);
      // @ts-ignore
      return builder.getBlob(properties.type);
    }
  }
}

interface ImageOptions {
  enabled?: boolean;
  handler?: (this: ImageDropAndPaste, dataUrl: string, type: string, data: ImageData) => void;
}

const imageType = /^image\/(gif|jpe?g|a?png|svg\+xml|webp|bmp)$/i;

function firstImage(data: DataTransfer) {
  const file = Array.from(data.files || []).find(item => imageType.test(item.type));
  if (file) return file;
  const item = Array.from(data.items || []).find(entry => imageType.test(entry.type));
  return item && item.getAsFile();
}

class ImageDropAndPaste {
  static ImageData = ImageData;

  private readers = new Set<FileReader>();

  constructor(readonly quill: any, readonly options: ImageOptions = {}) {
    // Capture before Quill 2's clipboard and uploader listeners, regardless of module order.
    quill.root.addEventListener('drop', this.handleDrop, true);
    quill.root.addEventListener('paste', this.handlePaste, true);
  }

  private handlePaste = (event: ClipboardEvent) => {
    if (event.clipboardData) this.handleImage(event, event.clipboardData);
  };

  private handleDrop = (event: DragEvent) => {
    if (event.dataTransfer) this.handleImage(event, event.dataTransfer, event);
  };

  private handleImage(event: Event, data: DataTransfer, drop?: DragEvent) {
    if (event.defaultPrevented) return;
    const file = firstImage(data);
    if (!file) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const { quill, options } = this;
    if (options.enabled === false || !quill.isEnabled()) return;
    if (drop) {
      const doc = quill.root.ownerDocument;
      const x = transformZoomData(drop.clientX);
      const y = transformZoomData(drop.clientY);
      const caret = doc.caretRangeFromPoint && doc.caretRangeFromPoint(x, y);
      const position = !caret && doc.caretPositionFromPoint && doc.caretPositionFromPoint(x, y);
      const node = caret ? caret.startContainer : position && position.offsetNode;
      const selection = doc.getSelection();
      if (selection && node && quill.root.contains(node)) {
        selection.collapse(node, caret ? caret.startOffset : position.offset);
      }
    }
    const range = quill.getSelection() || { index: quill.getLength() - 1, length: 0 };
    const originalContents = quill.getContents();
    const reader = new FileReader();
    this.readers.add(reader);
    reader.onloadend = () => this.readers.delete(reader);
    reader.onload = () => {
      if (!this.readers.has(reader) || !quill.isEnabled() || typeof reader.result !== 'string') return;
      // The saved range is only valid for the document in which the read started.
      if (!isEqual(originalContents.ops, quill.getContents().ops)) return;
      if (options.handler) {
        options.handler.call(this, reader.result, file.type, new ImageData(reader.result, file.type));
      } else {
        this.insert(reader.result, range);
      }
    };
    reader.readAsDataURL(file);
  }

  insert(dataUrl: string, range = this.quill.getSelection() || { index: this.quill.getLength() - 1, length: 0 }) {
    const { quill } = this;
    const Delta = quill.constructor.import('delta');
    quill.updateContents(new Delta().retain(range.index).delete(range.length).insert({ image: dataUrl }), 'user');
    quill.setSelection(range.index + 1, 0, 'silent');
  }

  destroy() {
    this.quill.root.removeEventListener('drop', this.handleDrop, true);
    this.quill.root.removeEventListener('paste', this.handlePaste, true);
    this.readers.forEach(reader => {
      reader.onload = null;
      reader.onloadend = null;
      reader.abort();
    });
    this.readers.clear();
  }
}

export default ImageDropAndPaste;
