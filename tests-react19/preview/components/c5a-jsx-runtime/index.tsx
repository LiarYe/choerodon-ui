import { useState } from 'react';
import Checkbox from '../../../../components/checkbox';

export const title = 'C5a JSX Runtime';

export default function C5aJsxRuntimeDemo() {
  const [enabled, setEnabled] = useState(false);

  return (
    <section>
      <h2>{title}</h2>
      <Checkbox checked={enabled} onChange={event => setEnabled(event.target.checked)}>
        启用通知
      </Checkbox>
      <p role="status">通知状态：{enabled ? '已开启' : '已关闭'}</p>
    </section>
  );
}
