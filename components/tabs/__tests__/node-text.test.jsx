import React from 'react';
import ConfigProvider from 'choerodon-ui/lib/config-provider';
import Tabs from 'choerodon-ui/lib/tabs';
import { fireEvent, render, screen, waitFor } from '../../../tests/helpers/test-utils';

test('reports complete JSX titles on mount and tab change', async () => {
  const onTabsChange = jest.fn();
  render(
    <ConfigProvider onTabsChange={onTabsChange}>
      <Tabs defaultActiveKey="one">
        <Tabs.TabPane key="one" tab={<>First <b>tab</b></>}>One</Tabs.TabPane>
        <Tabs.TabPane key="two" tab={<span>Second <i>tab</i></span>}>Two</Tabs.TabPane>
      </Tabs>
    </ConfigProvider>,
  );
  await waitFor(() => expect(onTabsChange).toHaveBeenLastCalledWith(expect.objectContaining({ activeKey: 'one', title: 'First tab' })));
  fireEvent.click(screen.getByText('Second'));
  await waitFor(() => expect(onTabsChange).toHaveBeenLastCalledWith(expect.objectContaining({ activeKey: 'two', title: 'Second tab' })));
});
