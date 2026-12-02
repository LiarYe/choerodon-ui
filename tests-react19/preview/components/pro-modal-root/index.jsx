import React, { useState } from 'react';
import Modal from '../../../../components-pro/modal';
import ModalProvider from '../../../../components-pro/modal-provider';

export const title = 'Pro Modal：默认宿主与指定 portal';

function openPair() {
  const first = Modal.open({ title: '第一个弹窗', children: '更新前' });
  const second = Modal.open({ title: '第二个弹窗' });
  first.update({ children: '已更新；第二个弹窗已关闭。' });
  second.close(true);
}

export default function ProModalRootDemo() {
  const [portal, setPortal] = useState(null);
  const [useProvider, setUseProvider] = useState(false);
  return (
    <section>
      <h2>{title}</h2>
      <label><input type="checkbox" checked={useProvider} onChange={e => setUseProvider(e.target.checked)} />使用 Provider（刷新后先选择模式，再打开弹窗；已创建的默认宿主会优先复用）</label>
      <button type="button" onClick={openPair}>连续打开两个，立即更新第一个并关闭第二个</button>
      <p>Provider portal 区域</p>
      <div ref={setPortal} style={{ position: 'relative', minHeight: 320, border: '1px dashed' }} />
      {useProvider && portal && <ModalProvider getContainer={portal} />}
    </section>
  );
}
