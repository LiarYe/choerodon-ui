import { Component, ReactNode } from 'react';
import { UploadFile, UploadProps } from '../../upload/interface';

type RcUploadFile = File & { uid: string };

interface RcUploadProps extends Pick<UploadProps,
  'accept' | 'action' | 'className' | 'customRequest' | 'data' | 'directory' | 'disabled' | 'fileInputClick'
  | 'headers' | 'multiple' | 'name' | 'onError' | 'onProgress' | 'onStart' | 'onSuccess' | 'prefixCls'
  | 'requestFileKeys' | 'style' | 'supportServerRender' | 'withCredentials'> {
  beforeUpload?: (file: RcUploadFile, files: RcUploadFile[]) => boolean | PromiseLike<unknown>;
  beforeUploadFiles?: (files: RcUploadFile[]) => boolean;
  confirmBatchUpload?: (files: File[]) => File[] | false | PromiseLike<File[] | false>;
  onReject?: (files: RcUploadFile[]) => void;
  children?: ReactNode;
  component?: React.ElementType;
  multipart?: boolean;
  onReady?: () => void;
}

interface Uploader {
  abort(file?: UploadFile | string): void;
  upload(file: UploadFile, fileList: UploadFile[]): void;
}

export default class Upload extends Component<RcUploadProps> {
  uploader: Uploader | null;
  abort(file?: UploadFile | string): void;
}
