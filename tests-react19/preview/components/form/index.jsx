import React, { useState } from 'react';
import Form from '../../../../components/form';

export const title = 'Form 包装后的静态属性';

function Profile() {
  const [result, setResult] = useState('尚未读取');
  return (
    <Form>
      <button type="button" onClick={() => setResult(Wrapped.schema === Profile.schema ? Wrapped.schema.label : '引用不一致')}>
        读取并比较静态属性
      </button>
      <output>{result}</output>
    </Form>
  );
}
Profile.schema = { label: '个人资料（同一引用）' };
const Wrapped = Form.create()(Profile);
export default Wrapped;
