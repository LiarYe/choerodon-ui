import React, { useState } from 'react';
import ConfigProvider from '../../../../components/config-provider';
import Tabs from '../../../../components/tabs';

export const title = 'Tabs：复合标题文本';

export default function TabsNodeTextDemo() {
  const [change, setChange] = useState(null);
  return (
    <section>
      <h2>{title}</h2>
      <ConfigProvider onTabsChange={setChange}>
        <Tabs defaultActiveKey="overview">
          <Tabs.TabPane key="overview" tab={<>项目<b>概览</b></>}>项目概览内容</Tabs.TabPane>
          <Tabs.TabPane key="details" tab={<span>任务<b>明细</b></span>}>任务明细内容</Tabs.TabPane>
        </Tabs>
      </ConfigProvider>
      <p>onTabsChange：<output>{change && `${change.activeKey} → ${change.title}`}</output></p>
    </section>
  );
}
