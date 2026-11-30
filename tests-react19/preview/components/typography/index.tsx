import { useState } from 'react';
import Typography from '../../../../components-pro/typography';
import '../../../../components-pro/typography/style';

export const title = 'Typography 文本省略';

export default function TypographyDemo() {
  const [narrow, setNarrow] = useState(false);
  return (
    <section aria-labelledby="typography-title">
      <h2 id="typography-title">{title}</h2>
      <p>收窄容器观察省略，再放宽容器恢复完整段落。</p>
      <button type="button" onClick={() => setNarrow(!narrow)}>{narrow ? '放宽' : '收窄'}</button>
      <div style={{ width: narrow ? 160 : 560, maxWidth: '100%' }}>
        <Typography.Paragraph className="resize-paragraph" ellipsis={{ rows: 2, expandable: true, symbol: '展开' }}>
          清晨的列车驶过河谷，乘客透过车窗望见远山与村庄。沿着河岸继续前行，下一站便是此行的终点。
        </Typography.Paragraph>
      </div>
    </section>
  );
}
