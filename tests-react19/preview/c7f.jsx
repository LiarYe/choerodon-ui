import React, { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import ImageCrop from '../../components/image-crop';
import InputNumber from '../../components/input-number';

// Offline PNG fixture. Distinct halves make an empty or incorrect crop observable.
const canvas = document.createElement('canvas');
canvas.width = 320;
canvas.height = 160;
const ctx = canvas.getContext('2d');
ctx.fillStyle = 'red';
ctx.fillRect(0, 0, 160, 160);
ctx.fillStyle = 'blue';
ctx.fillRect(160, 0, 160, 160);
const src = canvas.toDataURL();

// Touch devices have to opt into the touch handlers of the input number.
const touchSupported = typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);

function Demo() {
  const [mode, setMode] = useState('');
  const [result, setResult] = useState('');
  const [revision, setRevision] = useState(0);
  const [mounted, setMounted] = useState(true);
  const [events, setEvents] = useState([]);
  return <main style={{ padding: 40 }}>
    <h1>C7f · React {React.version} StrictMode</h1>
    <img id="fixture" src={src} width="160" alt="红蓝 PNG 样图" />
    <button type="button" onClick={() => { setResult(''); setMode('crop'); }}>ImageCrop</button>
    <button type="button" onClick={() => { setResult(''); setMode('avatar'); }}>AvatarUpload</button>
    <button type="button" onClick={() => { setResult(''); setRevision(0); setMode('late'); }}>晚传 onOk</button>
    {mode === 'late' && <button type="button" onClick={() => setRevision(v => v + 1)}>更新回调 {revision}</button>}
    {(mode === 'crop' || mode === 'late') && <ImageCrop src={src} modalOk="导出" onOk={mode === 'late' && !revision ? undefined : async ({ url, blob, area }) => {
      const bitmap = await createImageBitmap(blob);
      setResult(JSON.stringify({ revision, url, bytes: blob.size, width: bitmap.width, height: bitmap.height, area }));
      bitmap.close();
    }} />}
    {mode === 'avatar' && <ImageCrop.AvatarUploader visible modalProps={{ okText: '提交头像' }} onClose={() => setMode('')} handleUpload={({ file, ...area }) => {
      setResult(JSON.stringify({ file: file.name, bytes: file.size, ...area }));
      setMode('');
    }} />}
    <pre id="result" style={{ overflow: 'auto' }}>{result}</pre>
    <button id="toggle" type="button" onClick={() => setMounted(v => !v)}>{mounted ? '卸载' : '重挂载'}</button>
    {mounted && <InputNumber useTouch={touchSupported} defaultValue={0} onChange={v => setEvents(prev => [...prev, Number(v)])} />}
    <output id="events">{JSON.stringify(events)}</output>
  </main>;
}
createRoot(document.getElementById('root')).render(<StrictMode><Demo /></StrictMode>);
