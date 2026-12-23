/* eslint-disable */
import { Component, createRef } from 'react';
import '../../lib';
import '../../pro/lib';
import BaseUpload from '../../lib/upload';
import ProUpload from '../../pro/lib/upload';
import Attachment from '../../pro/lib/attachment';
import Lov from '../../pro/lib/lov';
import LovInstance from '../../pro/lib/lov/Lov';
import Transfer from '../../pro/lib/transfer';
import Select from '../../pro/lib/select';
import { injectModal } from '../../pro/lib/modal-provider/ModalProvider';
import type { ModalContextValue } from '../../pro/lib/modal-provider/ModalContext';
import RcUpload from '../../lib/rc-components/upload';
import LocaleProvider from '../../lib/locale-provider';
import { changeRuntimeLocale, getRuntimeLocale } from '../../lib/locale-provider/utils';
import jaJP from '../../lib/locale-provider/ja_JP';
export { default as Steps } from '../../lib/steps';
export { default as Switch } from '../../lib/switch';
export { default as Table } from '../../lib/table';
export { default as TimePicker } from '../../lib/time-picker';
export { default as Tooltip } from '../../lib/tooltip';
export { default as TreeSelect } from '../../lib/tree-select';
export { default as AutoComplete } from '../../pro/lib/auto-complete';
import Tree from '../../lib/tree';
import ProTree from '../../pro/lib/tree';

type IsAny<T> = 0 extends (1 & T) ? true : false;
export const apiIsTyped: [IsAny<typeof Lov>, IsAny<typeof Attachment>, IsAny<typeof BaseUpload>, IsAny<typeof ProUpload>] = [false, false, false, false];

@injectModal
class Decorated extends Component<{ Modal?: ModalContextValue }> {
  render() { return null; }
}

class RequiresModal extends Component<{ Modal: ModalContextValue; title: string }> {
  render() { return this.props.title; }
}

const Wrapped = injectModal(RequiresModal);

export const views = <>
  <Decorated />
  <Wrapped title="Required injection" ref={createRef<RequiresModal>()} />
  <RcUpload onReject={files => { void files[0].uid.startsWith('rc-upload-'); }} />
  <Lov ref={createRef<LovInstance>()} onBeforeSelect={records => {
    const typed: IsAny<typeof records> = false;
    return !typed && Boolean(records);
  }} />
  <Transfer>{({ direction, onItemSelect, setTargetOption }) => (
    <button onClick={() => { onItemSelect([]); setTargetOption?.([]); }}>{direction}</button>
  )}</Transfer>
  <Transfer><Transfer.Option value="one">One</Transfer.Option></Transfer>
  <Tree showIcon showLine={{ showLeafIcon: true }} treeData={[{ key: 1, title: 'One' }]} icon={node => node.eventKey} />
  <ProTree onSelect={(_, { node, selectedNodes }) => { void [node.key, selectedNodes.map(selected => selected.key)]; }} />
  <BaseUpload.Dragger />
  <Attachment.Dragger />
  <Attachment.Group />
  <LocaleProvider locale={jaJP} />
</>;

changeRuntimeLocale(jaJP);
changeRuntimeLocale({ ...jaJP, PerformanceTable: { emptyMessage: 'Empty', loading: 'Loading' } });
export const performanceTableEmpty: string | undefined = getRuntimeLocale().PerformanceTable?.emptyMessage;

// @ts-expect-error The wrapped Lov must reject unrelated element refs.
export const invalidRef = <Lov ref={createRef<HTMLDivElement>()} />;
// @ts-expect-error Ordinary Select does not accept renderer children.
export const invalidSelect = <Select>{() => null}</Select>;
