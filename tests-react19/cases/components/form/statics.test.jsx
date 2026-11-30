import React from 'react';
import Form from 'choerodon-ui/lib/form';
import { render } from '../../../shared/render';

it('preserves the custom static object on the Form.create wrapper', () => {
  function Profile() { return <Form />; }
  Profile.schema = { name: 'profile' };
  const Wrapped = Form.create()(Profile);
  const { container } = render(<Wrapped />);
  expect(container.querySelector('form')).not.toBeNull();
  expect(Wrapped.schema).toBe(Profile.schema);
});
