import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { useLocation } from 'dumi';
import { ConfigProvider, configure, LocaleProvider } from 'choerodon-ui';
import { localeContext, ModalProvider } from 'choerodon-ui/pro';
import enUS from 'choerodon-ui/lib/locale-provider/en_US';
import zhCN from 'choerodon-ui/lib/locale-provider/zh_CN';
import proEnUS from 'choerodon-ui/pro/lib/locale-context/en_US';
import proZhCN from 'choerodon-ui/pro/lib/locale-context/zh_CN';
import moment from 'moment';
import 'moment/locale/zh-cn';
import { configure as configureMobx } from 'mobx';

let ready: Promise<void> | undefined;
function initialize() {
  if (typeof window === 'undefined') return Promise.resolve();
  if (!ready) {
    configureMobx({ enforceActions: 'always' });
    configure({
      lovQueryUrl: undefined,
      lovQueryAxiosConfig(code, _config, props) {
        const { params } = props || {};
        return { url: `/common/lov/dataset/${code}${code === 'LOV_CODE' && params ? `/${params.pagesize}/${params.page}` : ''}` };
      },
      uploadSecretLevelFlag: false,
      tooltipTheme(target) {
        switch (target) {
          case 'table-cell':
            return 'dark';
          case 'output':
            return 'dark';
          case 'label':
            return 'dark';
          case 'button':
            return 'dark';
          case 'select-option':
            return 'light';
          case 'validation':
            return 'light';
          case 'help':
            return 'light';
          case 'text-field-disabled':
            return 'light';
          default:
            return 'light';
        }
      },
    });
    ready = import('../mocks').then(({ default: mock }) => mock());
  }
  return ready;
}

export default function DemoEnvironment({ children, locale, across }: {
  children: ReactNode | ((ready: boolean) => ReactNode); locale: string; across?: boolean;
}) {
  const location = useLocation();
  const [activeLocale, setActiveLocale] = useState('');
  const [error, setError] = useState<Error>();
  const cn = locale === 'zh-CN';
  useEffect(() => {
    let current = true;
    moment.locale(cn ? 'zh-cn' : 'en');
    localeContext.setLocale(cn ? proZhCN : proEnUS);
    initialize().then(() => { if (current) setActiveLocale(locale); }, setError);
    return () => { current = false; };
  }, [locale, cn]);
  if (error) throw error;
  const active = activeLocale === locale;
  const content = typeof children === 'function' ? children(active) : active && children;
  return <ConfigProvider performanceEnabled={{ Table: true }}>
    <LocaleProvider locale={cn ? zhCN : enUS}>
      {across ? content : <ModalProvider location={location}>{content}</ModalProvider>}
    </LocaleProvider>
  </ConfigProvider>;
}
