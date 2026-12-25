import React from 'react';
import RichText from 'choerodon-ui/pro/lib/rich-text';
import BaseEditor from 'choerodon-ui/pro/lib/rich-text/BaseEditor';
import DataSet from 'choerodon-ui/pro/lib/data-set';
import { act, fireEvent, render, waitFor, within } from '../../../tests/helpers/test-utils';

const pixel = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jL7sAAAAASUVORK5CYII=';
const history = [
  { insert: '历史标题', attributes: { bold: true } },
  { insert: '\n正文' },
  { insert: { image: pixel }, attributes: { width: '28' } },
];
const editors = new WeakMap();

class InstanceMarker {
  constructor(quill, { label }) {
    quill.root.setAttribute('aria-label', label);
    editors.set(quill.root, quill);
  }
}
const { Quill } = RichText;
Quill.register('modules/instanceMarker', InstanceMarker);

function makeData(content = history) {
  return new DataSet({ fields: [{ name: 'content', type: 'object' }], data: [{ content }] });
}

const primary = { modules: { instanceMarker: { label: '主编辑器' }, imageDropAndPaste: true } };
const secondary = { modules: { toolbar: ['bold', 'italic'], instanceMarker: { label: '对照编辑器' }, imageDropAndPaste: false } };
function primaryToolbar({ id }) {
  return <div id={id} aria-label="主工具栏">
    <button type="button" className="ql-bold" />
    <button type="button" className="ql-italic" />
  </div>;
}

function DocumentFixture() {
  const [data, setData] = React.useState(() => makeData());
  const [other] = React.useState(() => makeData([{ insert: '独立文档' }]));
  const [savedOps, setSavedOps] = React.useState();
  const [reloaded, setReloaded] = React.useState();
  const [generation, setGeneration] = React.useState(0);
  const [disabled, setDisabled] = React.useState(false);

  const save = () => {
    setSavedOps(JSON.stringify(data.current.get('content')));
    setReloaded(undefined);
  };
  const reload = () => {
    const next = makeData(JSON.parse(savedOps));
    setData(next);
    setReloaded(JSON.stringify(next.current.get('content')));
    setGeneration(n => n + 1);
  };

  return <section>
    <RichText toolbar={primaryToolbar} key={generation} dataSet={data} name="content" disabled={disabled} options={primary} />
    <RichText toolbar="none" dataSet={other} name="content" options={secondary} />
    <button type="button" onClick={save}>保存全文</button>
    <button type="button" disabled={savedOps === undefined} onClick={reload}>重载全文</button>
    <button type="button" onClick={() => data.current.set('content', [{ insert: '外部赋值' }])}>外部赋值</button>
    <button type="button" onClick={() => setDisabled(d => !d)}>{disabled ? '启用编辑' : '禁用编辑'}</button>
    <RichText.RichTextViewer aria-label="全文 Viewer" deltaOps={(reloaded ?? savedOps) && JSON.parse(reloaded ?? savedOps)} />
    <pre aria-label="已保存的操作">{savedOps}</pre>
    <pre aria-label="已重载的操作">{reloaded}</pre>
  </section>;
}

let host;
let ui;
let view;
const editor = (name = '主编辑器') => editors.get(ui.getByLabelText(name));
const click = name => fireEvent.click(ui.getByRole('button', { name }));
const saved = () => { click('保存全文'); return JSON.parse(ui.getByLabelText('已保存的操作').textContent); };

function mount(element) {
  view.rerender(element);
}

beforeEach(() => {
  view = render(<DocumentFixture />, { reactStrictMode: true });
  ({ container: host } = view);
  ui = within(host);
});

afterEach(() => {
  delete Range.prototype.getBoundingClientRect;
});

test('registered modules receive independent real editors; a local edit saves and reloads the complete formatted document', () => {
  const first = editor();
  const second = editor('对照编辑器');
  expect(first).not.toBe(second);
  expect(first.root.querySelector('strong').textContent).toBe('历史标题');
  expect(first.root.querySelector('img').getAttribute('width')).toBe('28');
  act(() => { first.insertText(6, '改', 'user'); first.setSelection(6, 1, 'silent'); });
  const expectedOps = [
    { insert: '历史标题', attributes: { bold: true } },
    { insert: '\n正改文' },
    { insert: { image: history[2].insert.image }, attributes: { width: '28' } },
    { insert: '\n' },
  ];
  const expectViewer = () => {
    const viewer = ui.getByLabelText('全文 Viewer').querySelector('.ql-editor');
    expect(Array.from(viewer.childNodes, node => [node.nodeName, node.textContent])).toEqual([
      ['STRONG', '历史标题'], ['BR', ''], ['#text', '正改文'], ['IMG', ''], ['P', ''],
    ]);
    const image = viewer.querySelector('img');
    expect(image.getAttribute('src')).toBe(expectedOps[2].insert.image);
    expect(image.getAttribute('width')).toBe('28');
  };
  expect(saved()).toEqual(expectedOps);
  expect(first.getSelection()).toMatchObject({ index: 6, length: 1 });
  expect(first.getContents().ops).toEqual(expectedOps);
  expectViewer();
  click('重载全文');
  expect(JSON.parse(ui.getByLabelText('已重载的操作').textContent)).toEqual(expectedOps);
  expect(editor()).not.toBe(first);
  expect(editor().getContents().ops).toEqual(expectedOps);
  expectViewer();
  click('外部赋值');
  expect(editor().getText()).toBe('外部赋值\n');
  act(() => { editor().deleteText(0, editor().getLength(), 'user'); });
  expect(saved()).toBeNull();
  expect(second.getText()).toBe('独立文档\n');
});

test('uncontrolled BaseEditor reports an API edit back to its default document', async () => {
  const a = [{ insert: 'A\n' }];
  const b = [{ insert: 'B\n' }];
  const ref = React.createRef();
  const onChange = jest.fn();
  const onEditorChange = jest.fn((html, delta, source, view) => [source, view.getContents().ops]);
  const props = { defaultValue: a, toolbar: 'none', onChange, onEditorChange };
  mount(<BaseEditor ref={ref} {...props} />);
  const quill = ref.current.editor.getEditor();
  expect(quill.getContents().ops).toEqual(a);
  act(() => { quill.setContents(b, 'user'); });
  act(() => { quill.setContents(a, 'api'); });
  expect(onChange.mock.calls).toEqual([[b], [a]]);
  expect(onEditorChange.mock.results.map(result => result.value)).toEqual([['user', b], ['api', a]]);

  mount(<BaseEditor ref={ref} {...props} formats={['bold']} />);
  await act(async () => { await Promise.resolve(); });
  expect(ref.current.editor.getEditor()).not.toBe(quill);
  expect(ref.current.editor.getEditor().getContents().ops).toEqual(a);
  expect(onChange).toHaveBeenCalledTimes(2);
  expect(onEditorChange).toHaveBeenCalledTimes(2);
});

test('mounting historical ops leaves the record unchanged and clean', () => {
  const data = makeData();
  const onChange = jest.fn();
  const original = JSON.stringify(data.current.get('content'));
  mount(<RichText dataSet={data} name="content" onChange={onChange} />);
  expect(host.querySelector('.ql-editor strong').textContent).toBe('历史标题');
  expect(host.querySelector('.ql-editor img').getAttribute('width')).toBe('28');
  expect(JSON.stringify(data.current.get('content'))).toBe(original);
  expect(data.current.dirty).toBe(false);
  expect(onChange).not.toHaveBeenCalled();
});

test.each([['keeps images', ['italic', 'image']], ['excludes images', ['italic']]])('simultaneous value and formats change preserves new text when formats %s', async (_, formats) => {
  const onChange = jest.fn();
  const props = { onChange, toolbar: 'none' };
  mount(<RichText {...props} value={history} options={{ formats: ['bold', 'image'] }} />);
  expect(host.querySelector('.ql-editor').textContent).toContain('历史标题');
  const replacement = [{ insert: '新正文', attributes: { italic: true } }];
  mount(<RichText {...props} value={replacement} options={{ formats }} />);
  // The wrapper restores its previous snapshot in a microtask after regeneration.
  await act(async () => { await Promise.resolve(); });
  const content = host.querySelector('.ql-editor');
  expect(content.textContent).toBe('新正文');
  expect(content.querySelector('em').textContent).toBe('新正文');
  expect(onChange).not.toHaveBeenCalled();
});

test.each([null, []])('changing formats and clearing to %j in the same render does not restore stale content', async value => {
  const onChange = jest.fn();
  mount(<RichText value={history} options={{ formats: ['bold', 'image'] }} onChange={onChange} />);
  expect(host.querySelector('.ql-editor img')).not.toBeNull();
  await act(async () => {
    mount(<RichText value={value} options={{ formats: ['italic'] }} onChange={onChange} />);
    await Promise.resolve();
  });
  const content = host.querySelector('.ql-editor');
  expect(content.textContent).toBe('');
  expect(content.querySelector('img')).toBeNull();
  expect(onChange).not.toHaveBeenCalled();
});

test('deleting the last text of a formatted line saves null', () => {
  const quill = editor();
  act(() => { quill.setContents([{ insert: '标题' }, { insert: '\n', attributes: { header: 2 } }], 'user'); });
  expect(quill.root.querySelector('h2').textContent).toBe('标题');
  act(() => { quill.deleteText(0, 2, 'user'); });
  expect(saved()).toBeNull();
});

test('each real toolbar formats only its own editor selection', () => {
  const first = editor();
  const second = editor('对照编辑器');
  // jsdom has no layout, but Quill scrolls the focused selection on toolbar clicks.
  Range.prototype.getBoundingClientRect = () => host.getBoundingClientRect();
  const controls = quill => quill.getModule('toolbar').container;
  expect(controls(first)).not.toBe(controls(second));
  act(() => { first.setSelection(5, 2, 'silent'); fireEvent.click(controls(first).querySelector('.ql-italic')); });
  expect(first.root.querySelector('em').textContent).toBe('正文');
  expect(second.root.querySelector('em')).toBeNull();
  act(() => { second.setSelection(0, 2, 'silent'); fireEvent.click(controls(second).querySelector('.ql-bold')); });
  expect(second.root.querySelector('strong').textContent).toBe('独立');
  expect(first.root.querySelector('strong').textContent).toBe('历史标题');
});

function transfer(target, type) {
  const file = new File(['test image'], 'pixel.png', { type: 'image/png' });
  const data = { files: [file], items: [{ kind: 'file', type: file.type, getAsFile: () => file }], types: ['Files'], getData: () => '' };
  fireEvent[type](target, { [type === 'paste' ? 'clipboardData' : 'dataTransfer']: data });
}

function mountMatchingRows() {
  const data = makeData();
  const content = [...history, { insert: '\n' }];
  data.loadData([{ content }, { content }]);
  const props = { dataSet: data, toolbar: 'none', options: { modules: { instanceMarker: { label: '主编辑器' } } } };
  mount(<RichText {...props} name="content" />);
  return data;
}

test.each(['paste', 'drop'])('a pending %s cannot cross a switch between records with identical ops', async type => {
  const data = mountMatchingRows();
  const first = editor();
  const expected = first.getContents().ops;
  const read = jest.spyOn(FileReader.prototype, 'readAsDataURL');
  try {
    act(() => { transfer(first.root, type); });
    expect(read).toHaveBeenCalledTimes(1);
    const finished = new Promise(resolve => {
      read.mock.instances[0].addEventListener('loadend', resolve);
    });
    act(() => { data.current = data.get(1); });
    expect(editor()).not.toBe(first);
    await act(async () => { await finished; });
    expect(editor().getContents().ops).toEqual(expected);
    expect(first.getContents().ops).toEqual(expected);
    expect(data.records.map(record => record.dirty)).toEqual([false, false]);
  } finally {
    read.mockRestore();
  }
});

test('undo and redo work within one record but never undo initial contents or replay another record', () => {
  Range.prototype.getBoundingClientRect = () => host.getBoundingClientRect();
  const data = mountMatchingRows();
  const first = editor();
  const initial = first.getContents().ops;
  act(() => { first.history.undo(); });
  expect(first.getContents().ops).toEqual(initial);
  // Leave an undoable deletion behind when the later edit moves to the redo stack.
  act(() => { first.insertText(0, '旧', 'user'); });
  first.history.cutoff();
  act(() => { first.deleteText(0, 1, 'user'); });
  first.history.cutoff();
  act(() => { first.insertText(0, '改', 'user'); });
  const edited = first.getContents().ops;
  expect(data.current.get('content')).toEqual(edited);
  act(() => { first.history.undo(); });
  expect(data.current.get('content')).toEqual(initial);
  act(() => { first.history.redo(); });
  expect(data.current.get('content')).toEqual(edited);
  act(() => { first.history.undo(); });
  const previous = data.current;
  const next = data.get(1);
  expect(first.history.stack.undo.length).toBeGreaterThan(0);
  expect(previous.get('content')).toEqual(initial);
  expect(next.get('content')).toEqual(initial);
  act(() => { data.current = next; });
  const second = editor();
  act(() => { second.history.undo(); });
  expect(previous.get('content')).toEqual(initial);
  expect(next.get('content')).toEqual(initial);
  expect(second.getContents().ops).toEqual(initial);
  act(() => { second.history.redo(); });
  expect(second.getContents().ops).toEqual(initial);
  expect(data.current.dirty).toBe(false);
  act(() => { second.insertText(0, '新', 'user'); });
  expect(data.current.get('content')).not.toEqual(initial);
  act(() => { second.history.undo(); });
  expect(data.current.get('content')).toEqual(initial);
});

test('editor ref follows the active registered module and clears on unmount', () => {
  const saveRef = jest.fn();
  mount(<BaseEditor saveRef={saveRef} modules={{ instanceMarker: { label: 'ref 编辑器' } }} />);
  const refs = () => saveRef.mock.calls.map(([ref]) => ref);
  expect(refs().slice(-1)[0].getEditor()).toBe(editor('ref 编辑器'));
  mount(null);
  expect(refs().map(Boolean)).toEqual([true, false, true, false]);
});

test('only the live editor retains one capture listener per image event', () => {
  mount(null);
  const add = jest.spyOn(EventTarget.prototype, 'addEventListener');
  const remove = jest.spyOn(EventTarget.prototype, 'removeEventListener');
  const registrations = (spy, type) => spy.mock.calls.flatMap(([event, fn, capture], i) =>
    event === type && capture === true && spy.mock.instances[i].classList?.contains('ql-editor')
      ? [[spy.mock.instances[i], fn]] : []);
  try {
    mount(<BaseEditor modules={{ imageDropAndPaste: true, instanceMarker: { label: '监听编辑器' } }} />);
    const live = editor('监听编辑器').root;
    for (const type of ['paste', 'drop']) {
      const removed = registrations(remove, type);
      const active = registrations(add, type).filter(([el, fn]) => !removed.some(([node, cb]) => node === el && cb === fn));
      expect(active.map(([el]) => el)).toEqual([live]);
    }
    mount(null);
    for (const type of ['paste', 'drop']) expect(registrations(remove, type)).toEqual(registrations(add, type));
  } finally {
    add.mockRestore();
    remove.mockRestore();
  }
});

test('switching fields on the same record starts a new document even with identical ops', () => {
  const data = makeData();
  data.current.set('alternate', history);
  const props = { record: data.current, toolbar: 'none', options: { modules: { instanceMarker: { label: '主编辑器' } } } };
  mount(<RichText {...props} name="content" />);
  const first = editor();
  mount(<RichText {...props} name="alternate" />);
  expect(editor()).not.toBe(first);
  expect(editor().getContents().ops).toEqual(first.getContents().ops);
});

test('switching records unmounts the open image preview', async () => {
  const data = mountMatchingRows();
  await act(async () => { fireEvent.click(editor().root.querySelector('img')); });
  const dialog = await within(document.body).findByRole('dialog');
  act(() => { data.current = data.get(1); });
  expect(dialog.isConnected).toBe(false);
  expect(within(document.body).queryByRole('dialog')).toBeNull();
});

test.each(['user edit', 'external replacement'])('pending image paste preserves a later %s', async change => {
  const first = editor();
  const read = jest.spyOn(FileReader.prototype, 'readAsDataURL');
  try {
    await act(async () => {
      first.setSelection(0, 4, 'silent');
      transfer(first.root, 'paste');
      expect(read).toHaveBeenCalledTimes(1);
      const reader = read.mock.instances[0];
      const finished = new Promise(resolve => { reader.addEventListener('loadend', resolve); });
      if (change === 'user edit') first.insertText(0, '新输入', 'user');
      else first.setContents([{ insert: '另一条记录\n' }], 'api');
      const expected = first.getContents().ops;
      await finished;
      expect(first.getContents().ops).toEqual(expected);
    });
  } finally {
    read.mockRestore();
  }
});

test.each(['paste', 'drop'])('%s inserts one image per file only when enabled', async type => {
  const first = editor();
  const other = editor('对照编辑器');
  expect(first.getModule('imageDropAndPaste')).toBeTruthy();
  await act(async () => {
    transfer(other.root, type);
    transfer(first.root, type);
    await waitFor(() => expect(first.root.querySelectorAll('img')).toHaveLength(2));
  });
  expect(other.root.querySelectorAll('img')).toHaveLength(0);
  click('禁用编辑');
  expect(first.isEnabled()).toBe(false);
  await act(async () => {
    transfer(first.root, type);
    // Await a real FileReader task after dispatch, including the disabled negative path.
    const reader = new FileReader();
    await new Promise(resolve => { reader.onloadend = resolve; reader.readAsDataURL(new Blob(['barrier'])); });
  });
  expect(first.root.querySelectorAll('img')).toHaveLength(2);
  expect(saved().filter(op => op.insert.image)).toHaveLength(2);
});
