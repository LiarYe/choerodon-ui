import { useRef, useState } from 'react';
import BarCode, { CodeType } from '../../../../components/bar-code';
import CodeArea from '../../../../components-pro/code-area';
import DataSet from '../../../../components-pro/data-set';
import Picture from '../../../../components-pro/picture';
import type { PictureForwardRef } from '../../../../components-pro/picture/Picture';
import Table from '../../../../components-pro/table';

export const title = 'C6 编辑内容与二维码';
const image = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="48" height="48"%3E%3Ccircle cx="24" cy="24" r="20" fill="teal"/%3E%3C/svg%3E';

export default function PublicPropsDemo() {
  const [dataSet] = useState(() => new DataSet({
    fields: [{ name: 'content', label: '内容' }],
    data: [{ content: 'React 19' }],
    paging: false,
  }));
  const picture = useRef<PictureForwardRef>(null);
  const [status, setStatus] = useState('');
  return (
    <section>
      <h2>{title}</h2>
      <p>编辑文本并移开焦点，表格和二维码会同步更新。</p>
      <CodeArea dataSet={dataSet} name="content" options={{ lineNumbers: true }}
        editorDidMount={(editor, value, configure) => {
          editor.getInputField().setAttribute('aria-label', '二维码内容');
          setStatus(`已载入：${value}`);
          configure();
        }}
      />
      <Table dataSet={dataSet}>
        <Table.Column name="content" />
        <Table.Column name="content" key="qr" header="二维码" renderer={({ value }) => (
          value ? <BarCode type={CodeType.QR} value={value} renderAs="svg" size={96} /> : null
        )} />
      </Table>
      <Picture ref={picture} src={image} alt="示例图标" width={48} height={48} objectFit="contain" preview={false} />
      <button type="button" onClick={() => setStatus(picture.current?.getImage()?.alt || '图片尚未加载')}>读取图片说明</button>
      <p role="status">{status}</p>
    </section>
  );
}
