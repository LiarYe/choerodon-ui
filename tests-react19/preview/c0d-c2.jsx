import React, { useEffect, useRef, useState } from 'react';
import ResizeObserver from '../../components/_util/resizeObserver';
import Trigger from '../../components/trigger/Trigger';
import { Action } from '../../components/trigger/enum';
import Button from '../../components-pro/button/Button';
import Modal from '../../components/modal';
import notification from '../../components/notification';
import message from '../../components/message';
import '../../components/modal/style';
import '../../components/message/style';
import '../../components/notification/style';
import '../../components/trigger/style';
import '../../components-pro/button/style';

function Sizes() {
  const [width, setWidth] = useState(160);
  const [disabled, setDisabled] = useState(false);
  const [reading, setReading] = useState({ size: '等待回调', count: 0 });
  return <section>
    <h2>1. 尺寸与监听</h2>
    <button type="button" onClick={() => setWidth(w => w === 160 ? 240 : 160)}>切换宽度</button>
    <button type="button" onClick={() => setDisabled(d => !d)}>{disabled ? '恢复监听' : '禁用监听'}</button>
    <ResizeObserver disabled={disabled} onResize={(w, h) => setReading(r => ({ size: `${w} × ${h} px`, count: r.count + 1 }))}>
      <div style={{ width, height: 48, background: '#dceeff' }}>{width} × 48 px</div>
    </ResizeObserver>
    <p>监听：{disabled ? '禁用' : '启用'}；最近回调：{reading.size}；回调次数：{reading.count}</p>
  </section>;
}

function Hosts() {
  const trigger = useRef(/** @type {Trigger | null} */ (null));
  const button = useRef(/** @type {Button | null} */ (null));
  const [refInfo, setRefInfo] = useState('未检查');
  const [inside, setInside] = useState(0);
  const [outside, setOutside] = useState(0);
  const [popup, setPopup] = useState({ hidden: true, opens: 0, closes: 0 });
  function inspect() {
    if (!trigger.current || !button.current) return;
    const host = trigger.current.getRootDomNode();
    button.current.focus();
    setRefInfo(`宿主 ${host instanceof Element ? host.tagName : '非元素'}；公开 ref 为 Pro Button：${button.current instanceof Button}；同一宿主：${button.current.getHostNode() === host}；焦点在宿主：${document.activeElement === host}`);
  }
  return <section>
    <h2>2. Trigger 宿主与公开 ref</h2>
    <Trigger ref={trigger} action={[Action.click]} popupAlign={{ points: ['tl', 'bl'] }}
      onPopupHiddenChange={hidden => setPopup(p => ({ hidden, opens: p.opens + Number(!hidden), closes: p.closes + Number(hidden) }))}
      popupContent={<button type="button" onClick={() => setInside(n => n + 1)}>弹层内点</button>}>
      <Button ref={button}>打开或关闭弹层</Button>
    </Trigger>
    <button type="button" onClick={() => setOutside(n => n + 1)}>弹层外点</button>
    <button type="button" onClick={inspect}>检查公开 ref 并聚焦</button>
    <p>{refInfo}</p>
    <p>{popup.hidden ? '已关闭' : '已打开'}；打开事件：{popup.opens}；关闭事件：{popup.closes}；内点：{inside}；外点：{outside}</p>
  </section>;
}

function Confirms() {
  const last = useRef(/** @type {ReturnType<typeof Modal.confirm> | null} */ (null));
  const [opens, setOpens] = useState(0);
  const [mounts, setMounts] = useState(0);
  const [cancels, setCancels] = useState(0);
  useEffect(() => () => last.current?.destroy(), []);
  function open(immediate) {
    const previous = last.current;
    const handle = Modal.confirm({ title: `确认框 #${opens + 1}`, cancelText: '取消确认框', okText: '确定',
      content: <span ref={node => { if (node) setMounts(n => n + 1); }}>生命周期检查</span>,
      onCancel: () => { setCancels(n => n + 1); },
    });
    last.current = handle;
    previous?.destroy();
    setOpens(n => n + 1);
    if (immediate) { handle.destroy(); handle.destroy(); }
  }
  return <section>
    <h2>3. Confirm 取消与销毁</h2>
    <button type="button" onClick={() => open(false)}>打开或再开 confirm</button>
    <button type="button" onClick={() => open(true)}>同轮打开并销毁两次</button>
    <p>打开请求：{opens}；内容挂载：{mounts}；取消回调：{cancels}</p>
  </section>;
}

function clearNotices() { notification.destroy(); message.destroy(); }
function Races() {
  const [round, setRound] = useState(0);
  const [snapshot, setSnapshot] = useState('未检查');
  useEffect(() => clearNotices, []);
  function send(label) {
    notification.open({ key: label, message: <span data-race="Notification">Notification {label}</span>, description: null, duration: 0 });
    message.info(<span data-race="Message">Message {label}</span>, 0);
  }
  function race() {
    const next = round + 1;
    send(`旧 #${next}`);
    clearNotices();
    send(`新 #${next}`);
    setRound(next);
    setSnapshot('等待检查');
  }
  function inspect() {
    const nodes = Array.from(document.querySelectorAll('[data-race]'));
    setSnapshot(`${nodes.length} 条：${nodes.map(node => node.textContent).join('、') || '无'}`);
  }
  return <section>
    <h2>4. Notification / Message 同轮竞态</h2>
    <button type="button" onClick={race}>同轮发送、销毁、再发</button>
    <button type="button" onClick={inspect}>检查残留消息</button>
    <button type="button" onClick={clearNotices}>销毁全部消息</button>
    <p>轮次：{round}；最近 DOM 检查：{snapshot}</p>
  </section>;
}

export default function LifecycleDemo() {
  return <article><h1>C0d–C2 专项验收</h1><Sizes /><Hosts /><Confirms /><Races /></article>;
}
