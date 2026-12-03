import React from 'react';
import { render } from '@testing-library/react';
import Collapse from '..';
import RcCollapse from '../../rc-components/collapse';

it.each([['public', Collapse], ['vendored', RcCollapse]])('%s panel shows its arrow by default and respects false', (_, Component) => {
  const expandIcon = jest.fn(() => <i data-custom-arrow="true" />);
  const { container } = render(
    <Component prefixCls="test-collapse" expandIcon={expandIcon}>
      <Component.Panel key="default" header="Default" />
      <Component.Panel key="hidden" header="Hidden" showArrow={false} />
    </Component>,
  );
  expect(expandIcon).toHaveBeenCalledTimes(1);
  expect(expandIcon).toHaveBeenCalledWith(expect.objectContaining({
    header: 'Default', showArrow: true, isActive: false, destroyInactivePanel: false, forceRender: false, hidden: false,
  }));
  expect(container.querySelectorAll('[data-custom-arrow]')).toHaveLength(1);
});

it('uses the same resolved props for the direct panel and its icon renderer', () => {
  const expandIcon = jest.fn(() => null);
  const { getByRole, getByText } = render(
    <RcCollapse.Panel prefixCls="panel" expandIcon={expandIcon} forceRender hidden={undefined}>
      Content
    </RcCollapse.Panel>,
  );
  expect(getByRole('button').getAttribute('aria-expanded')).toBe('false');
  expect(getByText('Content')).not.toBeNull();
  expect(expandIcon).toHaveBeenCalledWith(expect.objectContaining({
    isActive: false, destroyInactivePanel: false, showArrow: true, hidden: false, forceRender: true,
  }));
});
