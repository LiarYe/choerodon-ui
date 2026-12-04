import React, { useRef, useState } from 'react';
import RichText from 'choerodon-ui/pro/lib/rich-text';
import DataSet from 'choerodon-ui/pro/lib/data-set';

const pixel = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jL7sAAAAASUVORK5CYII=';
export const history = [
  { insert: '历史标题', attributes: { bold: true } },
  { insert: '\n正文' },
  { insert: { image: pixel }, attributes: { width: '28' } },
];
export const editors = new WeakMap();
class InstanceMarker {
  constructor(quill, { label }) {
    quill.root.setAttribute('aria-label', label);
    editors.set(quill.root, quill);
  }
}
RichText.Quill.register('modules/instanceMarker', InstanceMarker);
const options = label => ({ modules: { toolbar: ['bold', 'italic'], instanceMarker: { label }, imageDropAndPaste: label === '主编辑器' } });
const primary = { placeholder: '编辑历史文档', modules: { instanceMarker: { label: '主编辑器' }, imageDropAndPaste: true } };
function primaryToolbar({ id, dataSet }) {
  return <div id={id} aria-label={dataSet ? '主工具栏' : undefined}>
    <button type="button" className="ql-bold" />
    <button type="button" className="ql-italic" />
  </div>;
}
const secondary = options('对照编辑器');
export function makeData(content = history) {
  return new DataSet({ fields: [{ name: 'content', type: 'object' }], data: [{ content }] });
}
export default function EditorDemo({ initialContent = history, title = 'P4/P5 富文本全文往返', children }) {
  const field = useRef(null);
  const [editorOps, setEditorOps] = useState();
  const [data, setData] = useState(() => makeData(initialContent));
  const [other] = useState(() => makeData([{ insert: '独立文档' }]));
  const [saved, setSaved] = useState();
  const [reloaded, setReloaded] = useState();
  const save = () => {
    setSaved(JSON.stringify(data.current.get('content')));
    setReloaded(undefined);
  };
  const reload = () => {
    const next = makeData(JSON.parse(saved));
    setData(next);
    setReloaded(JSON.stringify(next.current.get('content')));
    setGeneration(n => n + 1);
  };
  const [generation, setGeneration] = useState(0);
  const [disabled, setDisabled] = useState(false);
  return <section>
    <h2>{title}</h2>
    {children}
    <p>分别选中两个编辑器中的文字，使用各自上方的粗体或斜体按钮，确认另一份文档没有变化。在正文中间编辑，保存后重载。主编辑器支持图片粘贴与拖放，对照编辑器关闭该模块。</p>
    <RichText ref={field} toolbar={primaryToolbar} key={generation} dataSet={data} name="content" disabled={disabled} options={primary} />
    <RichText toolbar="none" dataSet={other} name="content" options={secondary} />
    <button type="button" onClick={() => { field.current.focus(); setEditorOps(JSON.stringify(field.current.element.getContents().ops)); }}>聚焦并读取编辑器</button>
    <pre aria-label="编辑器全文">{editorOps}</pre>
    <button type="button" onClick={() => {
      const content = [...history, { insert: '\n' }];
      data.loadData([{ content }, { content }]);
    }}>载入两条同文记录</button>
    <button type="button" onClick={() => { data.current = data.get(data.current === data.get(0) ? 1 : 0); }}>切换记录</button>
    <button type="button" onClick={save}>保存全文</button>
    <button type="button" disabled={saved === undefined} onClick={reload}>重载全文</button>
    <button type="button" onClick={() => data.current.set('content', [{ insert: '外部赋值' }])}>外部赋值</button>
    <button type="button" onClick={() => data.current.set('content', null)}>清空</button>
    <button type="button" onClick={() => setDisabled(d => !d)}>{disabled ? '启用编辑' : '禁用编辑'}</button>
    <h3>已保存的 Viewer</h3>
    <RichText.RichTextViewer aria-label="全文 Viewer" deltaOps={(reloaded ?? saved) && JSON.parse(reloaded ?? saved)} />
    <pre aria-label="已保存的操作">{saved}</pre>
    <pre aria-label="已重载的操作">{reloaded}</pre>
  </section>;
}
