import { useState } from 'react';
import Avatar from '../../../../components/avatar';
import '../../../../components/avatar/style';

// Use custom icons: Group folding does not require the legacy text-avatar scaling path.
const renderInitial = (initial: string) => <span>{initial}</span>;

export default function AvatarDemo() {
  const [shape, setShape] = useState<'circle' | 'square'>('circle');
  const isCircle = shape === 'circle';

  return (
    <section aria-labelledby="avatar-title">
      <h2 id="avatar-title">Avatar 头像</h2>
      <p>切换头像形状，观察内部的人像图标是否保持显示。</p>
      <Avatar icon="person" size={64} shape={shape} />
      <p role="status">当前形状：{isCircle ? '圆形' : '方形'}</p>
      <button type="button" onClick={() => setShape(isCircle ? 'square' : 'circle')}>
        {isCircle ? '切换为方形' : '切换为圆形'}
      </button>
      <h3>头像分组</h3>
      <p>空项占第一个名额，A、B 所在的 Fragment 占第二个。点击 +1 查看折叠的 C。</p>
      <Avatar.Group maxCount={2} maxPopoverTrigger="click">
        {null}
        <>
          <Avatar icon="A" renderIcon={renderInitial} />
          <Avatar icon="B" renderIcon={renderInitial} />
        </>
        <Avatar icon="C" renderIcon={renderInitial} />
      </Avatar.Group>
    </section>
  );
}
